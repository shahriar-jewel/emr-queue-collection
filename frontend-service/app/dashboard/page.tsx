"use client"

import { useState, useEffect } from "react"
import { io, type Socket } from "socket.io-client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Clock, Stethoscope, User, ArrowLeft, RefreshCw } from "lucide-react"
import Link from "next/link"

interface Patient {
  id: string
  name: string
  phone: string
  timestamp: Date
  queueNumber: number
}

interface Doctor {
  id: string
  name: string
  specialization: string
  isAvailable: boolean
  maxPatients: number
  currentPatients: number
  isOnBreak: boolean
}

interface DoctorWiseWaiting {
  doctor: {
    id: string
    name: string
    specialization: string
  }
  waitingPatients: Array<{
    id: string
    name: string
    phone: string
    queueNumber: number
    assignedTime: Date
    priority: string
  }>
}

interface ServingPatient {
  patient: Patient
  doctor: Doctor
  startTime: Date
}

interface QueueState {
  waitingPatients: Patient[]
  servingPatients: ServingPatient[]
  completedCount: number
  doctors: Doctor[]
  doctorWiseWaitingPatients: DoctorWiseWaiting[]
}

interface RoomDisplay {
  roomNumber: string
  tokenNumber: number
}

interface LiveDashboardData {
  nurseRooms: RoomDisplay[]
  doctorRooms: RoomDisplay[]
  nextTokens: number[]
}
// </CHANGE>

export default function Dashboard() {
  const [socket, setSocket] = useState<Socket | null>(null)
  const [queueState, setQueueState] = useState<QueueState>({
    waitingPatients: [],
    servingPatients: [],
    completedCount: 0,
    doctors: [],
    doctorWiseWaitingPatients: [],
  })
  const [liveDashboardData, setLiveDashboardData] = useState<LiveDashboardData>({
    nurseRooms: [],
    doctorRooms: [],
    nextTokens: [],
  })
  // </CHANGE>
  const [isConnected, setIsConnected] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
    const newSocket = io("http://localhost:5000")
    setSocket(newSocket)

    newSocket.on("connect", () => {
      setIsConnected(true)
      newSocket.emit("requestLiveDashboardData")
      // </CHANGE>
    })

    newSocket.on("disconnect", () => {
      setIsConnected(false)
    })

    newSocket.on("queueUpdated", (data: QueueState) => {
      setQueueState(data)
    })

    newSocket.on("liveDashboardDataUpdated", (data: LiveDashboardData) => {
      setLiveDashboardData(data)
    })
    // </CHANGE>

    const timeInterval = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    return () => {
      newSocket.close()
      clearInterval(timeInterval)
    }
  }, [])

  const getServiceDuration = (startTime: Date) => {
    const diff = currentTime.getTime() - new Date(startTime).getTime()
    const minutes = Math.floor(diff / 60000)
    const seconds = Math.floor((diff % 60000) / 1000)
    return `${minutes}:${seconds.toString().padStart(2, "0")}`
  }

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
  }

  const displayTime = isMounted ? formatTime(currentTime) : "--:--:--"
  const displayDate = isMounted ? currentTime.toLocaleDateString() : "--/--/----"

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 p-2 sm:p-4 lg:p-6 xl:p-8">
      <div className="max-w-none mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 sm:mb-8 gap-4">
          <div className="w-full sm:w-auto">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-2 flex items-center gap-2 sm:gap-3">
              <Stethoscope className="h-6 w-6 sm:h-8 sm:w-8 lg:h-10 lg:w-10 text-blue-400 flex-shrink-0" />
              <span className="truncate">Live Dashboard</span>
            </h1>
            <p className="text-blue-200 text-sm sm:text-base">Real-time patient service monitoring</p>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 w-full sm:w-auto">
            <div className="text-left sm:text-right text-white order-2 sm:order-1">
              <div className="text-lg sm:text-xl lg:text-2xl font-mono">{displayTime}</div>
              <div className="text-xs sm:text-sm text-blue-200">{displayDate}</div>
            </div>
            <div className="flex items-center gap-2 order-1 sm:order-2">
              <div className={`w-3 h-3 rounded-full ${isConnected ? "bg-green-400" : "bg-red-400"}`} />
              <span className="text-white text-sm">{isConnected ? "Live" : "Offline"}</span>
            </div>
            <div className="flex gap-2 order-3 w-full sm:w-auto">
              <Link href="/" className="flex-1 sm:flex-none">
                <Button
                  variant="outline"
                  className="flex items-center justify-center gap-2 bg-transparent w-full sm:w-auto text-xs sm:text-sm"
                >
                  <ArrowLeft className="h-3 w-3 sm:h-4 sm:w-4 text-white" />
                  <span className="hidden xs:inline">Back to Queue</span>
                  <span className="xs:hidden text-white">Back</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6 sm:mb-8">
          {/* Nurse Table */}
          <Card className="bg-white/10 backdrop-blur-sm border-white/20">
            <CardHeader className="pb-4 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-t-lg border-b border-white/20">
              <CardTitle className="text-white text-center font-bold text-2xl">Nurse</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gradient-to-br from-blue-500/20 to-purple-500/20">
                    <th className="border-2 border-white/20 text-white font-bold text-xl py-3 px-4 text-center">
                      Room Number
                    </th>
                    <th className="border-2 border-white/20 text-white font-bold text-xl py-3 px-4 text-center">
                      Token Number
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {liveDashboardData.nurseRooms.length > 0 ? (
                    liveDashboardData.nurseRooms.map((room, index) => (
                      <tr key={index} className="bg-white/10 backdrop-blur-sm">
                        <td className="border border-white/20 text-white font-bold text-2xl py-4 px-4 text-center">
                          {room.roomNumber}
                        </td>
                        <td className="border border-white/20 text-white font-bold text-2xl py-4 px-4 text-center">
                          {room.tokenNumber}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr className="bg-gradient-to-br from-blue-500/20 to-purple-500/20">
                      <td
                        colSpan={2}
                        className="border border-white/20 text-white/70 font-bold text-xl py-8 text-center"
                      >
                        No patients with nurses
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* Doctor Table */}
          <Card className="bg-white/10 backdrop-blur-sm border-white/20">
            <CardHeader className="pb-4 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-t-lg border-b border-white/20">
              <CardTitle className="text-white text-center font-bold text-2xl">Doctor</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gradient-to-br from-blue-500/20 to-purple-500/20">
                    <th className="border-2 border-white/20 text-white font-bold text-xl py-3 px-4 text-center">
                      Room Number
                    </th>
                    <th className="border-2 border-white/20 text-white font-bold text-xl py-3 px-4 text-center">
                      Token Number
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {liveDashboardData.doctorRooms.length > 0 ? (
                    liveDashboardData.doctorRooms.map((room, index) => (
                      <tr key={index} className="bg-white/10 backdrop-blur-sm">
                        <td className="border border-white/20 text-white font-bold text-2xl py-4 px-4 text-center">
                          {room.roomNumber}
                        </td>
                        <td className="border border-white/20 text-white font-bold text-2xl py-4 px-4 text-center">
                          {room.tokenNumber}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr className="bg-gradient-to-br from-blue-500/20 to-purple-500/20">
                      <td
                        colSpan={2}
                        className="border border-white/20 text-white/70 font-bold text-xl py-8 text-center"
                      >
                        No patients with doctors
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div> 

        {/* Next Token Section */}
        <Card className="bg-white/10 backdrop-blur-sm border-white/20 mb-6 sm:mb-8">
          <CardHeader className="pb-4 bg-gradient-to-br from-blue-500/20 to-purple-500/20 border-b border-white/20">
            <CardTitle className="text-white font-bold text-2xl">Next Token</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {liveDashboardData.nextTokens.length > 0 ? (
              <p className="text-white font-bold text-2xl leading-relaxed">
                {liveDashboardData.nextTokens.join(", ")}
              </p>
            ) : (
              <p className="text-white/70 font-bold text-xl text-center py-4">No tokens in queue</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
