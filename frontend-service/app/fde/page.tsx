"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import io, { type Socket } from "socket.io-client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import {
  User,
  UserPlus,
  LogOut,
  Users,
  Activity,
  Monitor,
  Ticket,
  ClipboardList,
  Menu,
  FileText,
  LayoutDashboard,
  Receipt,
  X,
} from "lucide-react"
import { toast } from "@/hooks/use-toast"
// import { useToast } from "@/components/ui/use-toast"

interface Patient {
  id: string
  name: string
}

const NEXT_PUBLIC_SOCKET_BASE_URL = process.env.NEXT_PUBLIC_SOCKET_BASE_URL
const NEXT_PUBLIC_API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL

interface Nurse {
  id: string
  userId: string
  name: string
  specialization: string
  isAvailable: boolean
  currentPatients: number
  maxPatients: number
}

interface QueueState {
  nurses: Nurse[]
  totalPatients: number
  waitingPatients: number
}

interface ActiveToken {
  id: string
  tokenNumber: number
  patientId: string
  patientName: string
  appointmentTime: Date
  priority: string
  createdAt: Date
  updatedAt: Date
}

export default function FDEDashboard() {
  const [socket, setSocket] = useState<Socket | null>(null)
  const [queueState, setQueueState] = useState<QueueState>({
    nurses: [],
    totalPatients: 0,
    waitingPatients: 0,
  })
  const [isConnected, setIsConnected] = useState(false)
  const [userName, setUserName] = useState("")

  const [activeTokens, setActiveTokens] = useState<ActiveToken[]>([])
  const [checkedTokens, setCheckedTokens] = useState<ActiveToken[]>([])
  const [isLoadingNurses, setIsLoadingNurses] = useState(true)

  const [showBulkAssignModal, setShowBulkAssignModal] = useState(false)
  const [selectedTokenIds, setSelectedTokenIds] = useState<string[]>([])
  const [isAssigning, setIsAssigning] = useState(false)

  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const router = useRouter()
  // const { toast } = useToast()
  const [isSheetOpen, setIsSheetOpen] = useState(false)

  useEffect(() => {
    const userRole = localStorage.getItem("userRole")
    const storedUserName = localStorage.getItem("userName")
    if (userRole !== "fde") {
      router.push("/")
      return
    }
    setUserName(storedUserName || "FDE User")

    const newSocket = io(`http://localhost:5000`)
    setSocket(newSocket)

    newSocket.on("connect", () => {
      setIsConnected(true)
      newSocket.emit("requestActiveTokens")
      newSocket.emit("requestCheckedTokens")
      newSocket.emit("requestFDEQueueUpdate")
    })

    newSocket.on("disconnect", () => {
      setIsConnected(false)
    })

    newSocket.on("queueUpdated", (data: any) => {
      setQueueState({
        nurses: data.nurses || [],
        totalPatients: data?.totalPatients || 0,
        waitingPatients: data?.waitingPatients || 0,
      })
      setIsLoadingNurses(false)
    })

    newSocket.on("activeTokensUpdated", (data: { tokens: ActiveToken[] }) => {
      setActiveTokens(data.tokens)
    })

    newSocket.on("checkedTokensUpdated", (data: { tokens: ActiveToken[] }) => {
      setCheckedTokens(data.tokens)
    })

    const minLoadingTimer = setTimeout(() => {
      setIsLoadingNurses(false)
    }, 2000)

    return () => {
      newSocket.close()
      clearTimeout(minLoadingTimer)
    }
  }, [router])

  const handleTokenCheck = (tokenId: string) => {
    if (socket) {
      socket.emit("markTokenChecked", { tokenId })
    }
  }

  const handleCancelToken = (tokenId: string) => {
    if (socket) {
      socket.emit("cancelToken", { tokenId })
    }
  }

  useEffect(() => {
    if (!socket) return

    socket.on("tokenCheckedSuccess", () => {
      toast({
        title: "Token Checked",
        description: "Token has been marked as checked",
      })
    })

    socket.on("tokenCheckError", (data: { message: string }) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: data.message || "Failed to check token",
      })
    })

    socket.on("tokenCancelledSuccess", () => {
      toast({
        title: "Token Cancelled",
        description: "Token has been cancelled successfully",
      })
    })

    socket.on("tokenCancelError", (data: { message: string }) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: data.message || "Failed to cancel token",
      })
    })

    return () => {
      socket.off("tokenCheckedSuccess")
      socket.off("tokenCheckError")
      socket.off("tokenCancelledSuccess")
      socket.off("tokenCancelError")
    }
  }, [socket, toast])

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedTokenIds(checkedTokens.map((t) => t.id))
    } else {
      setSelectedTokenIds([])
    }
  }

  const handleToggleToken = (tokenId: string) => {
    setSelectedTokenIds((prev) => (prev.includes(tokenId) ? prev.filter((id) => id !== tokenId) : [...prev, tokenId]))
  }

  const handleBulkAssign = () => {
    if (selectedTokenIds.length === 0) {
      toast({
        variant: "destructive",
        title: "No Tokens Selected",
        description: "Please select at least one token to assign",
      })
      return
    }

    setIsAssigning(true)

    if (socket) {
      socket.emit("bulkAssignToQueue", {
        tokenIds: selectedTokenIds.map((id) => id),
      })
    }
  }

  useEffect(() => {
    if (!socket) return

    socket.on("bulkAssignSuccess", () => {
      toast({
        variant: "success",
        title: "Assignment Complete",
        description: `Successfully assigned patients to the queue`,
      })

      setSelectedTokenIds([])

      setShowBulkAssignModal(false)

      setIsAssigning(false)
    })

    socket.on("bulkAssignError", (data: { message: string }) => {
      toast({
        variant: "destructive",
        title: "Assignment Failed",
        description: data.message || "Failed to assign tokens to nurses",
      })
      setIsAssigning(false)
    })

    return () => {
      socket.off("bulkAssignSuccess")
      socket.off("bulkAssignError")
    }
  }, [socket, toast])

  const handleLogout = () => {
    localStorage.removeItem("userRole")
    localStorage.removeItem("userName")
    localStorage.removeItem("userId")
    router.push("/")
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
                  <SheetTitle>FDE Menu</SheetTitle>
                </SheetHeader>
                <div className="mt-6 space-y-2">
                  <Link href="/fde" onClick={() => setIsSheetOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start gap-2 bg-blue-50">
                      <LayoutDashboard className="h-4 w-4" />
                      Dashboard
                    </Button>
                  </Link>
                  <Link href="/fde/prescriptions" onClick={() => setIsSheetOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start gap-2">
                      <FileText className="h-4 w-4" />
                      Prescription List
                    </Button>
                  </Link>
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
                <User className="h-10 w-10 text-blue-600" />
                Front Desk Executive
              </h1>
              <p className="text-gray-600">Patient registration and nurse assignment</p>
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Ticket className="h-5 w-5" />
                  Active Tokens ({activeTokens.length})
                </CardTitle>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowBulkAssignModal(true)}
                  className="flex items-center gap-1"
                >
                  <ClipboardList className="h-4 w-4" />
                  Checked ({checkedTokens.length})
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[250px] overflow-y-auto">
                {activeTokens.length > 0 ? (
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-gray-50 border-b">
                      <tr>
                        <th className="text-left py-2 px-2 font-semibold text-gray-700 w-8"></th>
                        <th className="text-left py-2 px-2 font-semibold text-gray-700">Token</th>
                        <th className="text-left py-2 px-2 font-semibold text-gray-700">Name</th>
                        <th className="text-left py-2 px-2 font-semibold text-gray-700">Date</th>
                        <th className="text-left py-2 px-2 font-semibold text-gray-700">Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeTokens.map((token) => (
                        <tr key={token.id} className="border-b hover:bg-blue-50 transition-colors">
                          <td className="py-2 px-2">
                            <Checkbox
                              onCheckedChange={() => handleTokenCheck(token.id)}
                              onClick={(e) => e.stopPropagation()}
                            />
                          </td>
                          <td className="py-2 px-2 font-semibold text-blue-600">
                            T{String(token.tokenNumber).padStart(3, "0")}
                          </td>
                          <td className="py-2 px-2 text-gray-800">{token.patientName}</td>
                          <td className="py-2 px-2 text-gray-600 text-xs">
                            {new Date(token.appointmentTime).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            })}
                          </td>
                          <td className="py-2 px-2 text-gray-600 text-xs">
                            {new Date(token.appointmentTime).toLocaleTimeString("en-US", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Ticket className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>No active tokens</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Available Nurses
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingNurses ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="p-4 rounded-lg border bg-gray-100 border-gray-200 animate-pulse">
                      <div className="flex items-center justify-between mb-3">
                        <div className="h-6 w-32 bg-gray-300 rounded" />
                        <div className="h-5 w-16 bg-gray-300 rounded-full" />
                      </div>
                      <div className="h-4 w-48 bg-gray-300 rounded mb-2" />
                      <div className="flex items-center justify-between mb-3">
                        <div className="h-4 w-24 bg-gray-300 rounded" />
                        <div className="w-20 h-2 bg-gray-300 rounded-full" />
                      </div>
                      <div className="h-1 w-full bg-gray-200 rounded my-3" />
                      <div className="h-8 w-full bg-gray-300 rounded" />
                    </div>
                  ))}
                </div>
              ) : queueState.nurses.length > 0 ? (
                <div className="max-h-[520px] overflow-y-auto scrollbar-hide">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {queueState.nurses.map((nurse) => (
                      <div
                        key={nurse.userId}
                        className={`p-4 rounded-lg border ${
                          nurse.isAvailable && nurse.currentPatients < nurse.maxPatients
                            ? "bg-green-50 border-green-200"
                            : "bg-red-50 border-red-200"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="font-semibold text-lg">{nurse.name}</h3>
                          <Badge
                            variant={
                              nurse.isAvailable && nurse.currentPatients < nurse.maxPatients ? "default" : "destructive"
                            }
                          >
                            {nurse.isAvailable && nurse.currentPatients < nurse.maxPatients ? "Available" : "Busy"}
                          </Badge>
                        </div>
                        <p className="text-gray-600 text-sm mb-2">{nurse.specialization}</p>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-sm text-gray-600">
                            Patients: {nurse.currentPatients}/{nurse.maxPatients}
                          </span>
                          <div className="w-20 bg-gray-200 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full ${
                                nurse.currentPatients >= nurse.maxPatients ? "bg-red-500" : "bg-green-500"
                              }`}
                              style={{ width: `${(nurse.currentPatients / nurse.maxPatients) * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No nurses available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Dialog open={showBulkAssignModal} onOpenChange={setShowBulkAssignModal}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5" />
                Checked Tokens ({checkedTokens.length})
              </DialogTitle>
              <DialogDescription>
                Select tokens to assign to queue. Patients will be distributed evenly among available nurses.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {checkedTokens.length > 0 ? (
                <>
                  <div className="flex items-center gap-2 border-b pb-2">
                    <Checkbox
                      checked={selectedTokenIds.length === checkedTokens.length}
                      onCheckedChange={handleSelectAll}
                    />
                    <span className="text-sm font-semibold">Select All</span>
                  </div>

                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {checkedTokens.map((token) => (
                      <div key={token.id} className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50">
                        <Checkbox
                          checked={selectedTokenIds.includes(token.id)}
                          onCheckedChange={() => handleToggleToken(token.id)}
                        />
                        <div className="flex-1 grid grid-cols-4 gap-2 text-sm">
                          <div>
                            <span className="font-semibold text-blue-600">
                              T{String(token.tokenNumber).padStart(3, "0")}
                            </span>
                          </div>
                          <div className="col-span-2">
                            <span className="text-gray-800">{token.patientName}</span>
                          </div>
                          <div className="text-right text-gray-600 text-xs">
                            {new Date(token.updatedAt).toLocaleTimeString("en-US", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleCancelToken(token.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t">
                    <span className="text-sm text-gray-600">{selectedTokenIds.length} token(s) selected</span>
                    <Button
                      onClick={handleBulkAssign}
                      disabled={selectedTokenIds.length === 0 || isAssigning}
                      className="min-w-40"
                    >
                      {isAssigning ? "Assigning..." : "Assign to Queue"}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <ClipboardList className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No checked tokens</p>
                  <p className="text-sm mt-1">Check tokens from the Active Tokens list to assign them</p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Total Patients Today</p>
                  <p className="text-3xl font-bold text-blue-600">{queueState.totalPatients}</p>
                </div>
                <UserPlus className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Waiting Patients</p>
                  <p className="text-3xl font-bold text-yellow-600">{queueState.waitingPatients}</p>
                </div>
                <Users className="h-8 w-8 text-yellow-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Available Nurses</p>
                  <p className="text-3xl font-bold text-green-600">
                    {queueState.nurses.filter((n) => n.isAvailable && n.currentPatients < n.maxPatients).length}
                  </p>
                </div>
                <Activity className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
