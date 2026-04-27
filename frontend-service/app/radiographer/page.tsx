"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { ChevronLeft, ChevronRight, X, LogOut, TestTube2, Monitor, Radiation } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Investigation {
  id: string
  name: string
  type: string
  price: number
}

interface Invoice {
  id: string
  prescriptionId: string
  patient: { id: string, name: string }
  items: Array<{
    investigationId: string
    name: string
    type: string
    price: number
  }>
  collectedInvestigations: string[]
  totalAmount: number
  status: string
  createdAt: string
}

export default function RadiographerPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [userName, setUserName] = useState("")

  const [patientFilter, setPatientFilter] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")

  const [debouncedPatientFilter, setDebouncedPatientFilter] = useState("")

  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const itemsPerPage = 5

  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [imagingInvestigations, setImagingInvestigations] = useState<
    Array<{ id: string; name: string; price: number; collected: boolean }>
  >([])
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedPatientFilter(patientFilter)
      setCurrentPage(1)
    }, 2000)
    return () => clearTimeout(timer)
  }, [patientFilter])

  useEffect(() => {
    const userRole = localStorage.getItem("userRole")
    const storedUserName = localStorage.getItem("name")
    if (userRole !== "radiographer") {
      router.push("/")
      return
    }
    if (storedUserName) {
      setUserName(storedUserName)
    }
    fetchInvoices()
  }, [currentPage, debouncedPatientFilter, dateFrom, dateTo, router])

  const fetchInvoices = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        patientName: debouncedPatientFilter,
        dateFrom: dateFrom,
        dateTo: dateTo,
      })

      const response = await fetch(`http://localhost:5000/api/v1/invoices?${params}`)
      const data = await response.json()
      setInvoices(data.invoices)
      setTotalPages(data.totalPages)
      setTotalCount(data.totalCount)
    } catch (error) {
      console.error("Error fetching invoices:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const clearFilters = () => {
    setPatientFilter("")
    setDateFrom("")
    setDateTo("")
    setCurrentPage(1)
  }

  const handleViewImagingTests = (invoice: Invoice) => {
    // Filter only lab investigations
    const collectedIds = invoice.collectedInvestigations || []
    const imagingTests = invoice.items
      .filter((item) => item.type === "imaging")
      .map((item) => ({
        id: item.investigationId,
        name: item.name,
        price: item.price,
        collected: collectedIds.includes(item.investigationId),
      }))

    setImagingInvestigations(imagingTests)
    setSelectedInvoice(invoice)
    setIsModalOpen(true)
  }

  const handleToggleCollected = (investigationId: string) => {
    setImagingInvestigations(
      imagingInvestigations.map((inv) => (inv.id === investigationId ? { ...inv, collected: !inv.collected } : inv)),
    )
  }

  const handleSaveCollected = async () => {
    if (!selectedInvoice) return

    setIsSaving(true)
    try {
      const collectedIds = imagingInvestigations.filter((inv) => inv.collected).map((inv) => inv.id)

      const response = await fetch(`http://localhost:5000/api/v1/invoices/${selectedInvoice.id}/collected`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          collectedInvestigationIds: collectedIds,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to save collected investigations")
      }

      toast({
        title: "Success",
        description: "Imaging collection status updated successfully",
      })

      // Refresh invoice list to get updated data
      await fetchInvoices()
      setIsModalOpen(false)
    } catch (error) {
      console.error("Error saving collected investigations:", error)
      toast({
        title: "Error",
        description: "Failed to save collection status",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleLogout = () => {
    localStorage.clear()
    router.push("/")
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center gap-3">
              <Radiation className="h-10 w-10 text-red-600" />
              Radiographer Dashboard
            </h1>
            <p className="text-gray-600">Imaging collection and processing</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="font-semibold text-gray-800">Welcome, {userName}</p>
            </div>
            <Button variant="outline" className="flex items-center gap-2 bg-transparent">
              <Monitor className="h-4 w-4" />
              Live Dashboard
            </Button>
            <Button
              onClick={handleLogout}
              variant="outline"
              className="flex items-center gap-2 bg-transparent text-red-600 border-red-200 hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>

        {/* Invoice List */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-bold">Patient Invoices</CardTitle>
              {(patientFilter || dateFrom || dateTo) && (
                <Button variant="outline" size="sm" onClick={clearFilters} className="gap-2 bg-transparent">
                  <X className="h-4 w-4" />
                  Clear Filters
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-10 bg-gray-100 rounded animate-pulse" />
                ))}
              </div>
            ) : invoices.length > 0 ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-blue-50 border-b">
                        <th className="py-2 px-3">
                          <div className="flex gap-1">
                            <Input
                              type="date"
                              placeholder="From"
                              value={dateFrom}
                              onChange={(e) => {
                                setDateFrom(e.target.value)
                                setCurrentPage(1)
                              }}
                              className="h-7 text-xs"
                            />
                            <Input
                              type="date"
                              placeholder="To"
                              value={dateTo}
                              onChange={(e) => {
                                setDateTo(e.target.value)
                                setCurrentPage(1)
                              }}
                              className="h-7 text-xs"
                            />
                          </div>
                        </th>
                        <th className="py-2 px-3">
                          <Input
                            placeholder="Filter patient..."
                            value={patientFilter}
                            onChange={(e) => setPatientFilter(e.target.value)}
                            className="h-7 text-xs"
                          />
                        </th>
                        <th className="py-2 px-3"></th>
                        <th className="py-2 px-3"></th>
                      </tr>
                      <tr className="bg-gray-50 border-b text-xs">
                        <th className="text-left py-2 px-3 font-semibold text-gray-700">Date</th>
                        <th className="text-left py-2 px-3 font-semibold text-gray-700">Patient</th>
                        <th className="text-left py-2 px-3 font-semibold text-gray-700">Total Amount</th>
                        <th className="text-left py-2 px-3 font-semibold text-gray-700 w-20">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.map((invoice) => (
                        <tr key={invoice.id} className="border-b hover:bg-blue-50 transition-colors text-xs">
                          <td className="py-1.5 px-3 text-gray-600">
                            {new Date(invoice.createdAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </td>
                          <td className="py-1.5 px-3 text-gray-700 truncate max-w-xs" title={invoice.patient.name}>
                            {invoice.patient.name}
                          </td>
                          <td className="py-1.5 px-3 text-gray-700">৳{invoice.totalAmount}</td>
                          <td className="py-1.5 px-3">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0"
                              onClick={() => handleViewImagingTests(invoice)}
                            >
                              <Radiation className="h-4 w-4 text-red-600" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-gray-600">
                    Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalCount)}{" "}
                    of {totalCount} invoices
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <div className="flex items-center gap-1">
                      {[...Array(Math.min(5, totalPages))].map((_, i) => {
                        const pageNum = i + 1
                        return (
                          <Button
                            key={pageNum}
                            variant={currentPage === pageNum ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCurrentPage(pageNum)}
                            className="w-8"
                          >
                            {pageNum}
                          </Button>
                        )
                      })}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-12 text-gray-500">No invoices found</div>
            )}
          </CardContent>
        </Card>

        {/* Lab Tests Modal */}
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="max-w-md" aria-describedby="">
            <DialogHeader>
              <DialogTitle>Lab Investigations</DialogTitle>
              <p className="text-sm text-gray-600">Patient: {selectedInvoice?.patient.name}</p>
            </DialogHeader>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {imagingInvestigations.length > 0 ? (
                imagingInvestigations.map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Checkbox checked={inv.collected} onCheckedChange={() => handleToggleCollected(inv.id)} />
                      <div>
                        <p className="font-medium text-sm">{inv.name}</p>
                        <p className="text-xs text-gray-500">৳{inv.price}</p>
                      </div>
                    </div>
                    {inv.collected && (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">Collected</span>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-center text-gray-500 py-4">No lab investigations in this invoice</p>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsModalOpen(false)} disabled={isSaving}>
                Cancel
              </Button>
              <Button onClick={handleSaveCollected} disabled={isSaving}>
                {isSaving ? "Saving..." : "Save Collection Status"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
