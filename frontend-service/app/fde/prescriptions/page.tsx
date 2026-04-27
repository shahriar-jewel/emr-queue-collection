"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import io, { type Socket } from "socket.io-client"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { toast } from "@/hooks/use-toast"
import {
  Menu,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  X,
  Eye,
  Monitor,
  LogOut,
  Receipt,
  Trash2,
} from "lucide-react"

interface Prescription {
  id: string
  patientId: string
  patientName: string
  doctorId: string
  doctorName: string
  diagnosis: string
  medications: string
  instructions: string
  nextVisit: string
  chiefComplaints: string
  pastHistory: string
  examination: string
  investigation: string
  investigations: Investigation[]
  advice: string
  referredTo: string
  isInvoiced: boolean
  createdAt: string
}

interface Investigation {
  id: string
  name: string
  type: string
  price: number
}

interface BillingItem {
  investigationId: string
  name: string
  type: string
  price: number
}

export default function PrescriptionList() {
  const router = useRouter()
  const [socket, setSocket] = useState<Socket | null>(null)
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isConnected, setIsConnected] = useState(false)
  const [userName, setUserName] = useState("")

  const [patientFilter, setPatientFilter] = useState("")
  const [doctorFilter, setDoctorFilter] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")

  const [debouncedPatientFilter, setDebouncedPatientFilter] = useState("")
  const [debouncedDoctorFilter, setDebouncedDoctorFilter] = useState("")

  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const itemsPerPage = 5
  const [isSheetOpen, setIsSheetOpen] = useState(false)

  const [selectedPrescription, setSelectedPrescription] = useState<Prescription | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const [isBillingModalOpen, setIsBillingModalOpen] = useState(false)
  const [billingPrescription, setBillingPrescription] = useState<Prescription | null>(null)
  const [billingItems, setBillingItems] = useState<BillingItem[]>([])
  const [availableInvestigations, setAvailableInvestigations] = useState<Investigation[]>([])
  const [investigationSearch, setInvestigationSearch] = useState("")
  const [filteredInvestigations, setFilteredInvestigations] = useState<Investigation[]>([])

  useEffect(() => {
    const newSocket = io(`http://localhost:5000`)
    setSocket(newSocket)

    newSocket.on("connect", () => {
      setIsConnected(true)
    })

    newSocket.on("disconnect", () => {
      setIsConnected(false)
    })
  }, [router])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedPatientFilter(patientFilter)
      setCurrentPage(1)
    }, 2000)
    return () => clearTimeout(timer)
  }, [patientFilter])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedDoctorFilter(doctorFilter)
      setCurrentPage(1)
    }, 2000)
    return () => clearTimeout(timer)
  }, [doctorFilter])

  useEffect(() => {
    const userRole = localStorage.getItem("userRole")
    const storedUserName = localStorage.getItem("userName")
    if (userRole !== "fde" && userRole !== "doctor") {
      router.push("/")
      return
    }
    if (storedUserName) {
      setUserName(storedUserName)
    }
    fetchPrescriptions()
    fetchInvestigations()
  }, [currentPage, debouncedPatientFilter, debouncedDoctorFilter, dateFrom, dateTo, router])

  useEffect(() => {
    if (investigationSearch.trim()) {
      const filtered = availableInvestigations.filter((inv) =>
        inv.name.toLowerCase().includes(investigationSearch.toLowerCase()),
      )
      setFilteredInvestigations(filtered)
    } else {
      setFilteredInvestigations([])
    }
  }, [investigationSearch, availableInvestigations])

  const fetchPrescriptions = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        patientName: debouncedPatientFilter,
        doctorName: debouncedDoctorFilter,
        dateFrom: dateFrom,
        dateTo: dateTo,
      })

      const response = await fetch(`http://localhost:5000/api/v1/prescriptions?${params}`)
      const data = await response.json()
      setPrescriptions(data.prescriptions)
      setTotalPages(data.totalPages)
      setTotalCount(data.totalCount)
    } catch (error) {
       toast({
            title: `Error fetching prescriptions : ${error}`,
            variant: "destructive",
       })
    } finally {
      setIsLoading(false)
    }
  }

  const fetchInvestigations = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/v1/investigations")
      const data = await response.json()
      setAvailableInvestigations(data.investigations)
    } catch (error) {
      toast({
            title: `Error fetching investigations : ${error}`,
            variant: "destructive",
       })
    }
  }

  const clearFilters = () => {
    setPatientFilter("")
    setDoctorFilter("")
    setDateFrom("")
    setDateTo("")
    setCurrentPage(1)
  }

  const handleViewDetails = (prescription: Prescription) => {
    setSelectedPrescription(prescription)
    setIsModalOpen(true)
  }

  const handleOpenBilling = (prescription: Prescription) => {
    setBillingPrescription(prescription)
    if (prescription.isInvoiced) {
      setBillingItems([])
      setIsBillingModalOpen(true)
      return
    }

    const items: BillingItem[] = []
    if (prescription.investigations && prescription.investigations.length > 0) {
      prescription.investigations.forEach((investigation) => {
        items.push({
          investigationId: investigation.id,
          name: investigation.name,
          type: investigation.type,
          price: investigation.price,
        })
      })
    }

    setBillingItems(items)
    setIsBillingModalOpen(true)
  }

  const handleAddInvestigation = (investigation: Investigation) => {
    // Check if already added
    if (!billingItems.find((item) => item.investigationId === investigation.id)) {
      setBillingItems([
        ...billingItems,
        {
          investigationId: investigation.id,
          name: investigation.name,
          type: investigation.type,
          price: investigation.price,
        },
      ])
    }
    setInvestigationSearch("")
  }

  const handleRemoveInvestigation = (investigationId: string) => {
    setBillingItems(billingItems.filter((item) => item.investigationId !== investigationId))
  }

  const calculateTotal = () => {
    return billingItems.reduce((sum, item) => sum + Number(item.price), 0)
  }

  const handleLogout = () => {
    localStorage.removeItem("userRole")
    localStorage.removeItem("userName")
    localStorage.removeItem("userId")
    router.push("/")
  }

  const handleGenerateInvoice = async () => {
    if (!billingPrescription || billingItems.length === 0) {
        toast({
            title: "Please add at least one investigation",
            variant: "destructive",
        })
      return
    }

    try {
      const response = await fetch("http://localhost:5000/api/v1/invoices", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prescriptionId: billingPrescription.id,
          patientId: billingPrescription.patientId,
          items: billingItems,
          totalAmount: calculateTotal(),
        }),
      })

      const data = await response.json()

      if (data.success) {
        toast({ title: "Invoice generated successfully!",  variant: "success" })
        setIsBillingModalOpen(false)
        setBillingItems([])
        setBillingPrescription(null)
        fetchPrescriptions()
      } else {
        toast({ title: "Failed to generate invoice" })
      }
    } catch (error) {
      console.error("Error generating invoice:", error)
      toast({ title: "Error generating invoice" })
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="bg-white">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64">
                <SheetHeader>
                  <SheetTitle>Menu</SheetTitle>
                </SheetHeader>
                <div className="mt-6 space-y-2">
                  <Link href="/fde" onClick={() => setIsSheetOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start gap-2">
                      <LayoutDashboard className="h-4 w-4" />
                      Dashboard
                    </Button>
                  </Link>
                  <Button variant="ghost" className="w-full justify-start gap-2 bg-blue-50">
                    <FileText className="h-4 w-4" />
                    Prescription List
                  </Button>
                  <Link href="/fde/invoices" onClick={() => setIsSheetOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start gap-2">
                        <Receipt className="h-4 w-4" />
                           Invoice List
                    </Button>
                  </Link>
                </div>
              </SheetContent>
            </Sheet>

            <div>
              <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center gap-3">
                <FileText className="h-10 w-10 text-blue-600" />
                Prescription List
              </h1>
              <p className="text-gray-600">View all patient prescriptions</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="font-semibold text-gray-800">Welcome, {userName}</p>
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${isConnected ? "bg-green-500" : "bg-red-500"}`} />
                <span className="text-sm text-gray-600">{isConnected ? "Connected" : "Disconnected"}</span>
              </div>
            </div>
            <Link href="/dashboard">
              <Button variant="outline" className="flex items-center gap-2 bg-transparent">
                <Monitor className="h-4 w-4" />
                Live Dashboard
              </Button>
            </Link>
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

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>All Prescriptions ({totalCount})</CardTitle>
              {(patientFilter || doctorFilter || dateFrom || dateTo) && (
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
            ) : prescriptions.length > 0 ? (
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
                            placeholder="Filter doctor..."
                            value={doctorFilter}
                            onChange={(e) => setDoctorFilter(e.target.value)}
                            className="h-7 text-xs"
                          />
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
                      </tr>
                      <tr className="bg-gray-50 border-b text-xs">
                        <th className="text-left py-2 px-3 font-semibold text-gray-700">Date</th>
                        <th className="text-left py-2 px-3 font-semibold text-gray-700">Doctor</th>
                        <th className="text-left py-2 px-3 font-semibold text-gray-700">Patient</th>
                        <th className="text-left py-2 px-3 font-semibold text-gray-700 w-20">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {prescriptions.map((prescription) => (
                        <tr key={prescription.id} className="border-b hover:bg-blue-50 transition-colors text-xs">
                          <td className="py-1.5 px-3 text-gray-600">
                            {new Date(prescription.createdAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </td>
                          <td className="py-1.5 px-3 text-gray-700 truncate max-w-xs" title={prescription.doctorName}>
                            {prescription.doctorName}
                          </td>
                          <td className="py-1.5 px-3 text-gray-700 truncate max-w-xs" title={prescription.patientName}>
                            {prescription.patientName}
                          </td>
                          <td className="py-1.5 px-3">
                            <div className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0"
                                onClick={() => handleViewDetails(prescription)}
                              >
                                <Eye className="h-4 w-4 text-blue-600" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0"
                                onClick={() => handleOpenBilling(prescription)}
                              >
                                <Receipt className="h-4 w-4 text-green-600" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-gray-600">
                    Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalCount)}{" "}
                    of {totalCount} prescriptions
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
              <div className="text-center py-12 text-gray-500">
                <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p>No prescriptions found</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Prescription Details Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Prescription Details</DialogTitle>
          </DialogHeader>
          {selectedPrescription && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="font-semibold text-gray-700">Patient Name:</p>
                  <p className="text-gray-600">{selectedPrescription.patientName}</p>
                </div>
                <div>
                  <p className="font-semibold text-gray-700">Doctor Name:</p>
                  <p className="text-gray-600">{selectedPrescription.doctorName}</p>
                </div>
                <div>
                  <p className="font-semibold text-gray-700">Date:</p>
                  <p className="text-gray-600">
                    {new Date(selectedPrescription.createdAt).toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-gray-700">Next Visit:</p>
                  <p className="text-gray-600">{selectedPrescription.nextVisit || "N/A"}</p>
                </div>
              </div>

              {selectedPrescription.chiefComplaints && (
                <div>
                  <p className="font-semibold text-gray-700">Chief Complaints:</p>
                  <p className="text-gray-600 whitespace-pre-wrap">{selectedPrescription.chiefComplaints}</p>
                </div>
              )}

              {selectedPrescription.pastHistory && (
                <div>
                  <p className="font-semibold text-gray-700">Past History:</p>
                  <p className="text-gray-600 whitespace-pre-wrap">{selectedPrescription.pastHistory}</p>
                </div>
              )}

              {selectedPrescription.examination && (
                <div>
                  <p className="font-semibold text-gray-700">Examination:</p>
                  <p className="text-gray-600 whitespace-pre-wrap">{selectedPrescription.examination}</p>
                </div>
              )}

              {selectedPrescription.diagnosis && (
                <div>
                  <p className="font-semibold text-gray-700">Diagnosis:</p>
                  <p className="text-gray-600 whitespace-pre-wrap">{selectedPrescription.diagnosis}</p>
                </div>
              )}

              {selectedPrescription.investigation && (
                <div>
                  <p className="font-semibold text-gray-700">Investigation:</p>
                  <p className="text-gray-600 whitespace-pre-wrap">{selectedPrescription.investigation}</p>
                </div>
              )}

              {selectedPrescription.medications && (
                <div>
                  <p className="font-semibold text-gray-700">Medications:</p>
                  <p className="text-gray-600 whitespace-pre-wrap">{selectedPrescription.medications}</p>
                </div>
              )}

              {selectedPrescription.advice && (
                <div>
                  <p className="font-semibold text-gray-700">Advice:</p>
                  <p className="text-gray-600 whitespace-pre-wrap">{selectedPrescription.advice}</p>
                </div>
              )}

              {selectedPrescription.referredTo && (
                <div>
                  <p className="font-semibold text-gray-700">Referred To:</p>
                  <p className="text-gray-600">{selectedPrescription.referredTo}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isBillingModalOpen} onOpenChange={setIsBillingModalOpen}>
        <DialogContent className="max-w-xl max-h-[85vh] flex flex-col p-0">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-green-600" />
              Generate Invoice
            </DialogTitle>
          </DialogHeader>
          {billingPrescription && (
            <>
              {billingPrescription.isInvoiced ? (
                <div className="p-6 space-y-4">
                  <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg text-center">
                    <p className="text-yellow-800 font-semibold">This prescription is already invoiced</p>
                    <p className="text-yellow-700 text-sm mt-2">Invoice has been generated for this prescription</p>
                  </div>
                  <div className="flex justify-end">
                    <Button variant="outline" size="sm" onClick={() => setIsBillingModalOpen(false)}>
                      Close
                    </Button>
                  </div>
                </div>
              ) : (
            <>
              {/* Scrollable content area */}
              <div className="flex-1 overflow-y-auto space-y-3 text-sm px-6">
                {/* Patient Information */}
                <div className="bg-blue-50 p-3 rounded-lg">
                  <p className="font-semibold text-gray-800 mb-2">Patient Information</p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-gray-600">Name:</span>
                      <span className="ml-2 font-medium">{billingPrescription.patientName}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Date:</span>
                      <span className="ml-2 font-medium">
                        {new Date(billingPrescription.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Add Investigation */}
                <div>
                  <label className="text-xs font-semibold text-gray-700 mb-1 block">Add Investigation</label>
                  <div className="relative">
                    <Input
                      placeholder="Search investigation..."
                      value={investigationSearch}
                      onChange={(e) => setInvestigationSearch(e.target.value)}
                      className="h-8 text-xs"
                    />
                    {filteredInvestigations.length > 0 && (
                      <div className="absolute z-10 w-full mt-1 bg-white border rounded-md shadow-lg max-h-40 overflow-y-auto">
                        {filteredInvestigations.map((inv) => (
                          <div
                            key={inv.id}
                            className="px-3 py-2 hover:bg-blue-50 cursor-pointer text-xs flex justify-between items-center"
                            onClick={() => handleAddInvestigation(inv)}
                          >
                            <div>
                              <p className="font-medium">{inv.name}</p>
                              <p className="text-gray-500">{inv.type}</p>
                            </div>
                            <span className="font-semibold text-green-600">৳{inv.price}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Billing Items Cart */}
                <div className="pb-4">
                  <p className="text-xs font-semibold text-gray-700 mb-2">
                    Selected Investigations ({billingItems.length})
                  </p>
                  {billingItems.length > 0 ? (
                    <div className="space-y-1">
                      {billingItems.map((item, index) => (
                        <div
                          key={item.investigationId}
                          className="flex items-center justify-between bg-gray-50 p-2 rounded border text-xs"
                        >
                          <div className="flex-1">
                            <p className="font-medium text-gray-800">
                              {index + 1}. {item.name}
                            </p>
                            <p className="text-gray-500 text-[10px]">{item.type}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-semibold text-green-600">৳ {item.price}</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0 text-red-600 hover:bg-red-50"
                              onClick={() => handleRemoveInvestigation(item.investigationId)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-gray-400 py-4 text-xs">No investigations added</p>
                  )}
                </div>
              </div>

              {/* Fixed bottom section with total and buttons */}
              <div className="border-t bg-white p-6 pt-3 space-y-3">
                <div className="flex justify-between items-center bg-green-50 p-3 rounded-lg">
                  <span className="font-bold text-gray-800">Total Amount:</span>
                  <span className="text-xl font-bold text-green-600">৳ {calculateTotal()}</span>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setIsBillingModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={handleGenerateInvoice}>
                    Generate Invoice
                  </Button>
                </div>
              </div>
              </>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
