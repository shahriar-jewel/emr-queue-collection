"use client"

import { useState, useEffect } from "react"
import { io, type Socket } from "socket.io-client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Clock, Stethoscope, User, ArrowLeft, RefreshCw } from 'lucide-react'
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
  token: { tokenNumber: string }
  consultationStartTime: Date
}

interface QueueState {
  waitingPatients: Patient[]
  servingPatients: ServingPatient[]
  completedCount: number
  doctors: Doctor[]
  doctorWiseWaitingPatients: DoctorWiseWaiting[]
}

const NEXT_PUBLIC_SOCKET_BASE_URL = process.env.NEXT_PUBLIC_SOCKET_BASE_URL;

export default function Dashboard() {
  const [socket, setSocket] = useState<Socket | null>(null)
  const [queueState, setQueueState] = useState<QueueState>({
    waitingPatients: [],
    servingPatients: [],
    completedCount: 0,
    doctors: [],
    doctorWiseWaitingPatients: [],
  })
  const [isConnected, setIsConnected] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
    const newSocket = io(`http://localhost:5000`)
    setSocket(newSocket)

    newSocket.on("connect", () => {
      setIsConnected(true)
      newSocket.emit("requestDashboardQueueUpdate")
    })

    newSocket.on("disconnect", () => {
      setIsConnected(false)
    })

    newSocket.on("dashboardQueueUpdated", (data: QueueState) => {
      setQueueState(data)
    })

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
        {/* Statistics Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mb-6 sm:mb-8">
          <Card className="bg-white/10 backdrop-blur-sm border-white/20">
            <CardContent className="p-3 sm:p-4 lg:p-6">
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-blue-200 text-xs sm:text-sm truncate">Currently Serving</p>
                  <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-white">
                    {queueState?.servingPatients.length}
                  </p>
                </div>
                <User className="h-6 w-6 sm:h-7 sm:w-7 lg:h-8 lg:w-8 text-blue-400 flex-shrink-0 ml-2" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white/10 backdrop-blur-sm border-white/20">
            <CardContent className="p-3 sm:p-4 lg:p-6">
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-blue-200 text-xs sm:text-sm truncate">Waiting</p>
                  <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-white">
                    {queueState.waitingPatients.filter((patient) => patient && patient.id).length}
                  </p>
                </div>
                <Clock className="h-6 w-6 sm:h-7 sm:w-7 lg:h-8 lg:w-8 text-yellow-400 flex-shrink-0 ml-2" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white/10 backdrop-blur-sm border-white/20">
            <CardContent className="p-3 sm:p-4 lg:p-6">
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-blue-200 text-xs sm:text-sm truncate">Available Doctors</p>
                  <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-white">
                    {
                      queueState.doctors.filter(
                        (d) => d.currentPatients < d.maxPatients && !d.isOnBreak,
                      ).length
                    }
                  </p>
                </div>
                <Stethoscope className="h-6 w-6 sm:h-7 sm:w-7 lg:h-8 lg:w-8 text-green-400 flex-shrink-0 ml-2" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white/10 backdrop-blur-sm border-white/20">
            <CardContent className="p-3 sm:p-4 lg:p-6">
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-blue-200 text-xs sm:text-sm truncate">Completed Today</p>
                  <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-white">
                    {queueState.completedCount || 0}
                  </p>
                </div>
                <RefreshCw className="h-6 w-6 sm:h-7 sm:w-7 lg:h-8 lg:w-8 text-purple-400 flex-shrink-0 ml-2" />
              </div>
            </CardContent>
          </Card>
        </div>
        {/* Doctor-wise Waiting Patients */}
        {queueState.doctorWiseWaitingPatients.some((dw) => dw.waitingPatients.length > 0) && (
          <div className="mt-4 sm:mt-6 space-y-4 pb-4">
            {queueState.doctorWiseWaitingPatients
              .filter((dw) => dw.waitingPatients.length > 0)
              .map((doctorWaiting) => (
                <Card key={doctorWaiting.doctor.id} className="bg-white/10 backdrop-blur-sm border-white/20">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-white flex items-center gap-2 text-lg sm:text-xl">
                      <Stethoscope className="h-5 w-5 sm:h-6 sm:w-6 flex-shrink-0 text-green-400" />
                      <span className="truncate">{doctorWaiting.doctor.name}</span>
                      <Badge className="bg-blue-600 hover:bg-blue-600 text-white text-xs ml-2">
                        {doctorWaiting.waitingPatients.length} waiting
                      </Badge>
                    </CardTitle>
                    <p className="text-blue-200 text-sm mt-1">{doctorWaiting.doctor.specialization}</p>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 3xl:grid-cols-6 gap-3 sm:gap-4">
                      {doctorWaiting.waitingPatients.slice(0, 12).map((patient, index) => (
                        <div
                          key={patient.id}
                          className={`p-3 sm:p-4 rounded-lg border ${
                            index === 0 ? "bg-yellow-500/20 border-yellow-400/50" : "bg-white/5 border-white/20"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <Badge variant={index === 0 ? "default" : "secondary"} className="text-xs sm:text-sm">
                              #{patient.queueNumber}
                            </Badge>
                            {index === 0 && <Badge className="bg-yellow-600 hover:bg-yellow-600 text-xs">Next</Badge>}
                          </div>
                          <h4 className="font-semibold text-white text-sm sm:text-base truncate">{patient.name}</h4>
                          {/* <p className="text-blue-200 text-xs sm:text-sm truncate">{patient.phone}</p> */}
                          <p className="text-xs text-blue-300 mt-1 truncate">
                            Assigned: {isMounted ? formatTime(patient.assignedTime) : "--:--:--"}
                          </p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        )}
        {/* Currently Serving Patients */}
        <Card className="bg-white/10 backdrop-blur-sm border-white/20">
          <CardHeader className="pb-4">
            <CardTitle className="text-white flex items-center gap-2 text-lg sm:text-xl">
              <User className="h-5 w-5 sm:h-6 sm:w-6 flex-shrink-0" />
              <span className="truncate">Currently Serving Patients</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {queueState.servingPatients.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 3xl:grid-cols-6 gap-4 sm:gap-6">
                {queueState.servingPatients.map((serving) => (
                  <div
                    key={serving.patient.id}
                    className="bg-gradient-to-br from-blue-500/20 to-purple-500/20 backdrop-blur-sm border border-white/30 rounded-xl p-4 sm:p-6 hover:scale-105 transition-transform duration-200"
                  >
                    <div className="flex items-center justify-between mb-3 sm:mb-4">
                      <Badge className="bg-blue-600 hover:bg-blue-600 text-white font-bold text-sm sm:text-lg px-2 sm:px-3 py-1">
                        #{serving.token.tokenNumber}
                      </Badge>
                      <div className="text-right">
                        <div className="text-lg sm:text-xl lg:text-2xl font-mono font-bold text-white">
                          {isMounted ? getServiceDuration(serving.consultationStartTime) : "--:--"}
                        </div>
                        <div className="text-xs text-blue-200">Duration</div>
                      </div>
                    </div>
                    <div className="mb-3 sm:mb-4">
                      <h3 className="text-lg sm:text-xl font-bold text-white mb-1 truncate">{serving.patient.name}</h3>
                      <p className="text-blue-200 text-sm truncate">{serving.patient.phone}</p>
                    </div>
                    <Separator className="bg-white/20 mb-3 sm:mb-4" />
                    <div className="flex items-center gap-2 sm:gap-3 mb-2">
                      <Stethoscope className="h-4 w-4 sm:h-5 sm:w-5 text-green-400 flex-shrink-0" />
                      <span className="font-semibold text-white text-sm sm:text-base truncate">
                        {serving.doctor.name}
                      </span>
                    </div>
                    <p className="text-blue-200 text-xs sm:text-sm mb-2 sm:mb-3 truncate">
                      {serving.doctor.specialization}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-blue-300">
                      <Clock className="h-3 w-3 flex-shrink-0" />
                      <span className="truncate">
                        Started: {isMounted ? formatTime(serving.consultationStartTime) : "--:--:--"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 sm:py-12">
                <User className="h-12 w-12 sm:h-16 sm:w-16 text-white/30 mx-auto mb-3 sm:mb-4" />
                <p className="text-white/70 text-base sm:text-lg mb-2">No patients currently being served</p>
                <p className="text-blue-200 text-sm px-4">Patients will appear here when doctors start consultations</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
