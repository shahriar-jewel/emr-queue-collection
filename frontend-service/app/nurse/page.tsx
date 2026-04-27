"use client"

import { useState, useEffect } from "react"
import { io, type Socket } from "socket.io-client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Users,
  UserCheck,
  Clock,
  LogOut,
  Monitor,
  Stethoscope,
  User,
  X,
  FileText,
  UserCog,
  AlertTriangle,
  PhoneCall,
  Play,
} from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Input } from "@/components/ui/input"
import { toast } from "@/hooks/use-toast"
import { Textarea } from "@/components/ui/textarea"

interface Patient {
  id: string
  name: string
  phone: string
  timestamp: Date
  queueNumber: number
  priority: "normal" | "urgent" | "emergency"
}

interface Token {
  id: string
  tokenNumber: string
  status: string
}

interface Doctor {
  id: string
  userId: string
  name: string
  specialization: string
  isAvailable: boolean
  currentPatients: number
  maxPatients: number
  isOnBreak?: boolean
}

interface NursePatient {
  id: string // This is the nursePatient ID
  patient: Patient
  token: Token
  assignedTime: Date
  status: "waiting" | "in_care" | "ready_for_doctor"
  nurse: { id: string; userId: string }
  priority: string
}

interface QueueState {
  assignedPatients: NursePatient[]
  completedCount: number
  totalPatients: number
  availableDoctors: Doctor[]
}

const NEXT_PUBLIC_SOCKET_BASE_URL = process.env.NEXT_PUBLIC_SOCKET_BASE_URL

export default function NurseDashboard() {
  const [socket, setSocket] = useState<Socket | null>(null)
  const [queueState, setQueueState] = useState<QueueState>({
    assignedPatients: [],
    completedCount: 0,
    totalPatients: 0,
    availableDoctors: [],
  })
  const [isConnected, setIsConnected] = useState(false)
  const [userName, setUserName] = useState("")
  const [userId, setUserId] = useState("")
  const [showAdviceModal, setShowAdviceModal] = useState(false)
  const [selectedPatient, setSelectedPatient] = useState<NursePatient | null>(null)
  const [nurseAdvice, setNurseAdvice] = useState("")
  const [patientHeight, setPatientHeight] = useState("")
  const [patientWeight, setPatientWeight] = useState("")
  const [patientBPSystolic, setPatientBPSystolic] = useState("")
  const [patientBPDiastolic, setPatientBPDiastolic] = useState("")
  const [patientTemperature, setPatientTemperature] = useState("")
  const [patientSPO2, setPatientSPO2] = useState("")
  const [patientBMI, setPatientBMI] = useState("")
  const [selectedDoctorId, setSelectedDoctorId] = useState("")
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [callNextMessage, setCallNextMessage] = useState<{ type: string; text: string } | null>(null)
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [cancelReason, setCancelReason] = useState("")
  const [patientToCancel, setPatientToCancel] = useState<{ id: string; nurseId: string } | null>(null)
  // </CHANGE>
  const router = useRouter()

  // Load voices when component mounts
  useEffect(() => {
    const loadVoices = () => {
      const voices = speechSynthesis.getVoices()
      setAvailableVoices(voices)
      console.log(
        "Available voices:",
        voices.map((v) => ({ name: v.name, lang: v.lang })),
      )
    }

    // Load voices immediately if available
    loadVoices()

    // Also listen for voiceschanged event (some browsers load voices asynchronously)
    speechSynthesis.addEventListener("voiceschanged", loadVoices)

    return () => {
      speechSynthesis.removeEventListener("voiceschanged", loadVoices)
    }
  }, [])

  useEffect(() => {
    // Check authentication
    const userRole = localStorage.getItem("userRole")
    const storedUserName = localStorage.getItem("name")
    const storedNurseId = localStorage.getItem("userId")
    if (userRole !== "nurse") {
      router.push("/")
      return
    }
    setUserName(storedUserName || "Nurse")
    setUserId(storedNurseId || "")

    // Initialize socket connection
    const newSocket = io(`http://localhost:5000`)
    setSocket(newSocket)

    newSocket.on("connect", () => {
      setIsConnected(true)
      if (!userId || !newSocket) return
      newSocket.emit("requestNurseQueueUpdate", { userId })
      console.log("Socket connected")
    })

    newSocket.on("disconnect", () => {
      setIsConnected(false)
      console.log("Socket disconnected")
    })

    newSocket.on(`nurseQueueUpdated-${userId}`, (data: QueueState) => {
      setQueueState(data)
      setTimeout(() => setIsLoading(false), 2000)
    })

    newSocket.on("callNextPatientSuccess", () => {
      toast({
        title: "Assignment successful!",
        variant: "success",
      })
      playBell()
    })

    newSocket.on("callNextPatientError", (error) => {
      toast({
        title: error?.message,
        variant: "destructive",
      })
      return
    })

    newSocket.on("patientCancelledFromNurse", (data: { success: boolean }) => {
      if (data.success) {
        toast({
          title: "Patient cancelled successfully",
          variant: "success",
        })
        setTimeout(() => setCallNextMessage(null), 5000)
      }
    })

    newSocket.on("logoutSuccess", (data: { success: boolean }) => {
      if (data.success) {
        toast({
          title: "Successfully Logged Out",
          variant: "success",
        })
        localStorage.removeItem("userRole")
        localStorage.removeItem("userName")
        localStorage.removeItem("userId")
        router.push("/")
        setTimeout(() => setCallNextMessage(null), 5000)
      } else {
        toast({
          title: "Logout action failed!",
          variant: "destructive",
        })
      }
    })

    newSocket.on("cancelPatientError", (data: { message: string }) => {
      setCallNextMessage({ type: "error", text: data.message })
      setTimeout(() => setCallNextMessage(null), 5000)
    })

    setTimeout(() => setIsLoading(false), 2000)

    return () => {
      newSocket.close()
    }
  }, [router, userId])

  // Removed interval for currentTime as it's not used in the updated code

  const startCare = (nursePatientId: string, userId: string) => {
    if (!socket || !userId) return
    console.log("Starting care for nursePatient ID:", nursePatientId)
    console.log("Starting care by userId:", userId)
    socket.emit("startPatientCare", { nursePatientId, userId })
  }

  const openAdviceModal = (nursePatient: NursePatient) => {
    setSelectedPatient(nursePatient)
    setNurseAdvice("")
    setSelectedDoctorId("")
    setPatientHeight("")
    setPatientWeight("")
    setPatientBMI("")
    setPatientBPSystolic("")
    setPatientBPDiastolic("")
    setPatientTemperature("")
    setPatientSPO2("")
    setShowAdviceModal(true)
  }

  const closeAdviceModal = () => {
    setShowAdviceModal(false)
    setSelectedPatient(null)
    setNurseAdvice("")
    setSelectedDoctorId("")
    setPatientHeight("")
    setPatientWeight("")
    setPatientBMI("")
    setPatientBPSystolic("")
    setPatientBPDiastolic("")
    setPatientTemperature("")
    setPatientSPO2("")
  }

  const calculateBMI = (height: string, weight: string) => {
    const h = Number.parseFloat(height)
    const w = Number.parseFloat(weight)
    if (h > 0 && w > 0) {
      const bmi = (w / ((h / 100) * (h / 100))).toFixed(2)
      setPatientBMI(bmi)
    } else {
      setPatientBMI("")
    }
  }

  const handleHeightChange = (value: string) => {
    setPatientHeight(value)
    calculateBMI(value, patientWeight)
  }

  const handleWeightChange = (value: string) => {
    setPatientWeight(value)
    calculateBMI(patientHeight, value)
  }

  const handleSystolicChange = (value: string) => {
    setPatientBPSystolic(value)
  }

  const handleDiastolicChange = (value: string) => {
    setPatientBPDiastolic(value)
  }

  const handleTemperatureChange = (value: string) => {
    setPatientTemperature(value)
  }

  const completeNurseCareWithAdvice = () => {
    if (!selectedPatient || !socket) return

    socket.emit("completeNurseCareWithAdvice", {
      nursePatientId: selectedPatient.id,
      nurseAdvice: nurseAdvice.trim(),
      assignedDoctorId: selectedDoctorId || null,
    })

    closeAdviceModal()
  }

  const speakInBangla = (patientName: string, queueNumber: number, doctorName: string) => {
    // Create both Bangla and English text
    const banglaText = `${patientName}, Apnar serial number ${queueNumber}। Onugroho korey ${doctorName} aer kokkhey jaan।`
    const englishText = `${patientName}, your queue number is ${queueNumber}. Please proceed to Doctor ${doctorName}.`

    console.log(
      "Available voices for speech:",
      availableVoices.map((v) => ({ name: v.name, lang: v.lang })),
    )

    // Try multiple approaches to find Bangla voice
    let banglaVoice = null

    // Method 1: Look for Bengali/Bangla language codes
    banglaVoice = availableVoices.find(
      (voice) =>
        voice.lang.toLowerCase().includes("bn") ||
        voice.lang.toLowerCase().includes("bengali") ||
        voice.lang.toLowerCase().includes("bangla"),
    )

    // Method 2: Look for voice names containing Bengali/Bangla
    if (!banglaVoice) {
      banglaVoice = availableVoices.find(
        (voice) =>
          voice.name.toLowerCase().includes("bengali") ||
          voice.name.toLowerCase().includes("bangla") ||
          voice.name.toLowerCase().includes("bn"),
      )
    }

    // Method 3: Look for Google voices that might support Bengali
    if (!banglaVoice) {
      banglaVoice = availableVoices.find(
        (voice) =>
          voice.name.toLowerCase().includes("google") &&
          (voice.lang.includes("bn") || voice.name.toLowerCase().includes("bengali")),
      )
    }

    console.log("Selected Bangla voice:", banglaVoice)

    const utterance = new SpeechSynthesisUtterance()

    if (banglaVoice) {
      console.log("Using Bangla voice:", banglaVoice.name, banglaVoice.lang)
      utterance.voice = banglaVoice
      utterance.text = banglaText
      utterance.lang = banglaVoice.lang
    } else {
      console.log("No Bangla voice found, using English")
      // Try to use a female English voice for better pronunciation of Bengali names
      const femaleEnglishVoice = availableVoices.find(
        (voice) =>
          voice.lang.startsWith("en") &&
          (voice.name.toLowerCase().includes("female") || voice.name.toLowerCase().includes("woman")),
      )

      if (femaleEnglishVoice) {
        utterance.voice = femaleEnglishVoice
      }

      utterance.text = banglaText
      utterance.lang = "bn-BD"
    }

    // Set speech parameters
    utterance.rate = 0.7 // Slower for clarity
    utterance.pitch = 1.0
    utterance.volume = 30.0

    // Add error handling
    utterance.onerror = (event) => {
      console.error("Speech synthesis error:", event.error)
      // Fallback to default voice
      const fallbackUtterance = new SpeechSynthesisUtterance(englishText)
      fallbackUtterance.rate = 0.7
      speechSynthesis.speak(fallbackUtterance)
    }

    utterance.onstart = () => {
      console.log("Speech started")
    }

    utterance.onend = () => {
      console.log("Speech ended")
    }

    // Cancel any ongoing speech and speak
    speechSynthesis.cancel()
    setTimeout(() => {
      speechSynthesis.speak(utterance)
    }, 100)
  }

  const assignToDoctor = () => {
    if (!selectedPatient || !selectedDoctorId || !socket || !userId) return

    socket.emit("assignPatientToDoctor", {
      nursePatientId: selectedPatient.id,
      doctorId: selectedDoctorId,
      tokenId: selectedPatient.token.id,
      userId: userId,
      nurseAdvice: nurseAdvice.trim(),
      patientHeight,
      patientWeight,
    })

    closeAdviceModal()
  }

  const handleLogout = () => {
    if (!socket || !userId) return
      socket.emit("requestLogout", {
        userId: userId,
        userRole: 'nurse'
    })
  }

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getWaitingTime = (assignedTime: Date) => {
    const now = new Date()
    const diff = now.getTime() - new Date(assignedTime).getTime()
    const minutes = Math.floor(diff / 60000)
    return `${minutes}m`
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "emergency":
        return "bg-red-500"
      case "urgent":
        return "bg-orange-500"
      default:
        return "bg-blue-500"
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "waiting":
        return "bg-yellow-100 border-yellow-200 text-yellow-800"
      case "in_care":
        return "bg-blue-100 border-blue-200 text-blue-800"
      case "ready_for_doctor":
        return "bg-green-100 border-green-200 text-green-800"
      default:
        return "bg-gray-100 border-gray-200 text-gray-800"
    }
  }

  const markAsEmergency = (nursePatientId: string) => {
    if (!socket || !userId) return
    socket.emit("markPatientAsEmergency", { nursePatientId, userId })
  }

  // Updated callNextPatient function name to match the button
  const callNextPatient = () => {
    if (!socket || !userId) return
    socket.emit("callNextPatientToNurse", { userId })
  }
  // </CHANGE>

  const openCancelModal = (nursePatientId: string, nurseId: string) => {
    setPatientToCancel({ id: nursePatientId, nurseId })
    setCancelReason("")
    setShowCancelModal(true)
  }

  const closeCancelModal = () => {
    setShowCancelModal(false)
    setPatientToCancel(null)
    setCancelReason("")
  }

  const confirmCancelPatient = () => {
    if (!socket || !userId || !patientToCancel || !cancelReason.trim()) return

    socket.emit("cancelPatientFromNurse", {
      nursePatientId: patientToCancel.id,
      nurseId: patientToCancel.nurseId,
      nurseUserId: userId,
      cancelReason: cancelReason.trim(),
    })

    closeCancelModal()
  }

  const playBell = () => {
    const audio = new Audio("/bell.wav")
    audio.play().catch((err) => console.log("Sound blocked:", err))
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-100 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center gap-3">
              <Users className="h-10 w-10 text-green-600" />
              Nurse Dashboard
            </h1>
            <p className="text-gray-600">Patient care and queue management</p>
          </div>
          <div className="flex items-center gap-4">
            <Button
              onClick={callNextPatient}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
              disabled={!isConnected}
            >
              <PhoneCall className="h-4 w-4 animate-ping" />
              Call Next Patient
            </Button>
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

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">My Patients</p>
                  <p className="text-3xl font-bold text-blue-600">{queueState.assignedPatients.length}</p>
                </div>
                <User className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">In Care</p>
                  <p className="text-3xl font-bold text-green-600">
                    {queueState.assignedPatients.filter((p) => p.token.status === "in_care").length}
                  </p>
                </div>
                <UserCheck className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Available Doctors</p>
                  <p className="text-3xl font-bold text-purple-600">
                    {
                      queueState.availableDoctors.filter((d) => d.currentPatients < d.maxPatients && !d.isOnBreak && !d.isAvailable)
                        .length
                    }
                  </p>
                </div>
                <Stethoscope className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Completed Today</p>
                  <p className="text-3xl font-bold text-gray-600">{queueState.completedCount}</p>
                </div>
                <Clock className="h-8 w-8 text-gray-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Assigned Patients */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              My Assigned Patients
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="p-4 rounded-lg border bg-gray-50 animate-pulse">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-12 bg-gray-300 rounded" />
                        <div className="w-3 h-3 rounded-full bg-gray-300" />
                      </div>
                      <div className="h-5 w-20 bg-gray-300 rounded" />
                    </div>
                    <div className="h-6 w-32 bg-gray-300 rounded mb-1" />
                    <div className="h-4 w-24 bg-gray-300 rounded mb-2" />
                    <div className="flex items-center justify-between mb-3">
                      <div className="h-3 w-20 bg-gray-300 rounded" />
                      <div className="h-3 w-16 bg-gray-300 rounded" />
                    </div>
                    <Separator className="mb-3" />
                    <div className="space-y-2">
                      <div className="h-9 w-full bg-gray-300 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : queueState.assignedPatients.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {queueState.assignedPatients.map((nursePatient) => (
                  <div
                    key={nursePatient.id}
                    className={`p-4 rounded-lg border ${getStatusColor(nursePatient.token.status)}`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">#{nursePatient.token.tokenNumber}</Badge>
                        <div className={`w-3 h-3 rounded-full ${getPriorityColor(nursePatient.patient.priority)}`} />
                      </div>
                      <span className="text-sm font-medium capitalize">
                        {nursePatient.token.status.replace("_", " ")}
                      </span>
                    </div>
                    <h3 className="font-semibold text-lg mb-1">{nursePatient.patient.name}</h3>
                    <p className="text-sm text-gray-600 mb-2">{nursePatient.patient.phone}</p>
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                      <span>Assigned: {formatTime(nursePatient.assignedTime)}</span>
                      <span>Waiting: {getWaitingTime(nursePatient.assignedTime)}</span>
                    </div>
                    <Separator className="mb-3" />
                    <div className="flex items-center justify-between gap-2">
                      {nursePatient.token.status === "waiting" && (
                        <Button
                          onClick={() => startCare(nursePatient?.id, nursePatient?.nurse?.userId)}
                          size="sm"
                          className="flex-1 bg-blue-600 hover:bg-blue-700"
                          disabled={!isConnected}
                          title="Start Care"
                        >
                          <Play className="h-4 w-4" />
                        </Button>
                      )}
                      {nursePatient.token.status === "in_care" && (
                        <Button
                          onClick={() => openAdviceModal(nursePatient)}
                          size="sm"
                          className="flex-1 bg-green-600 hover:bg-green-700"
                          disabled={!isConnected}
                          title="Complete Care"
                        >
                          <FileText className="h-4 w-4" />
                        </Button>
                      )}
                      {nursePatient.priority !== "emergency" && nursePatient.token.status !== "ready_for_doctor" && (
                        <Button
                          onClick={() => markAsEmergency(nursePatient.id)}
                          size="sm"
                          className="flex-1 bg-red-600 hover:bg-red-700"
                          disabled={!isConnected}
                          title="Mark as Emergency"
                        >
                          <AlertTriangle className="h-4 w-4" />
                        </Button>
                      )}
                      {nursePatient.token.status !== "ready_for_doctor" && (
                        <Button
                          onClick={() => openCancelModal(nursePatient.id, nursePatient.nurse.id)}
                          size="sm"
                          variant="destructive"
                          className="flex-1"
                          disabled={!isConnected}
                          title="Cancel Patient"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                      {nursePatient.token.status === "ready_for_doctor" && (
                        <div className="text-center py-2 w-full">
                          <p className="text-sm text-green-700 font-medium">Waiting for doctor assignment</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Users className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg">No patients assigned</p>
                <p className="text-sm">Patients will appear here when assigned by FDE</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Advice Modal */}
        {showAdviceModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeAdviceModal} />
            <div
              className={`relative bg-white shadow-2xl w-full max-w-md my-8 max-h-[calc(100vh)] overflow-y-auto transform transition-all duration-500 ${
                showAdviceModal ? "scale-100 opacity-100 translate-x-0" : "scale-95 opacity-0 -translate-x-full"
              }`}
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-800">Complete Patient Care</h2>
                  <Button variant="ghost" size="sm" onClick={closeAdviceModal} className="hover:bg-gray-100">
                    <X className="h-5 w-5" />
                  </Button>
                </div>

                {selectedPatient && (
                  <div className="space-y-6">
                    {/* Patient Info */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <h3 className="font-semibold text-blue-800 mb-2">Patient Information</h3>
                      <div className="space-y-1 text-sm">
                        <p>
                          <strong>Name:</strong> {selectedPatient.patient.name}
                        </p>
                        <p>
                          <strong>Phone:</strong> {selectedPatient.patient.phone}
                        </p>
                        <p>
                          <strong>Priority:</strong>{" "}
                          <span className="capitalize">{selectedPatient.patient.priority}</span>
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Height (cm)</label>
                          <Input
                            type="number"
                            placeholder="170"
                            value={patientHeight}
                            onChange={(e) => handleHeightChange(e.target.value)}
                            className="w-full"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Weight (kg)</label>
                          <Input
                            type="number"
                            placeholder="70"
                            value={patientWeight}
                            onChange={(e) => handleWeightChange(e.target.value)}
                            className="w-full"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">BMI</label>
                          <Input
                            type="text"
                            placeholder="Auto"
                            value={patientBMI}
                            readOnly
                            className="w-full bg-gray-50"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">BP (Systolic)</label>
                          <Input
                            type="number"
                            placeholder="170"
                            value={patientBPSystolic}
                            onChange={(e) => handleSystolicChange(e.target.value)}
                            className="w-full"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">BP (Diastolic)</label>
                          <Input
                            type="number"
                            placeholder="80"
                            value={patientBPDiastolic}
                            onChange={(e) => handleDiastolicChange(e.target.value)}
                            className="w-full"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Temperature (°F)</label>
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="98.6"
                            value={patientTemperature}
                            onChange={(e) => setPatientTemperature(e.target.value)}
                            className="w-full"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">SpO2 (%)</label>
                      <Input
                        type="number"
                        placeholder="98"
                        value={patientSPO2}
                        onChange={(e) => setPatientSPO2(e.target.value)}
                        className="w-full"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Assign to Doctor</label>
                      <Select value={selectedDoctorId} onValueChange={setSelectedDoctorId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a doctor" />
                        </SelectTrigger>
                        <SelectContent>
                          {queueState.availableDoctors.map((doctor) => (
                            <SelectItem
                              key={doctor.id}
                              value={doctor.id}
                              disabled={doctor.isOnBreak || doctor.currentPatients >= doctor.maxPatients || !doctor.isAvailable}
                            >
                              {doctor.name} - {doctor.specialization} ({doctor.currentPatients}/{doctor.maxPatients})
                              {doctor.isOnBreak && " (On Break)"}
                              {!doctor.isAvailable && " (Logged Out)"}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Action Buttons */}
                    <div className="space-y-3 pt-4">
                      {selectedDoctorId ? (
                        <Button
                          onClick={assignToDoctor}
                          className="w-full bg-purple-600 hover:bg-purple-700"
                          disabled={!patientHeight.trim() || !patientWeight.trim()}
                        >
                          <UserCog className="h-4 w-4 mr-2" />
                          Assign to {queueState.availableDoctors.find((d) => d.id === selectedDoctorId)?.name}
                        </Button>
                      ) : (
                        <div className="space-y-2"></div>
                      )}
                      <Button onClick={closeAdviceModal} variant="outline" className="w-full bg-transparent">
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {showCancelModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeCancelModal} />
            <div className="relative bg-white rounded-lg shadow-2xl w-full max-w-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-800">Cancel Patient</h2>
                <Button variant="ghost" size="sm" onClick={closeCancelModal} className="hover:bg-gray-100">
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Cancellation Reason <span className="text-red-500">*</span>
                  </label>
                  <Textarea
                    placeholder="Please provide a reason for cancellation..."
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    rows={4}
                    className="w-full resize-none"
                  />
                </div>

                <div className="flex gap-3">
                  <Button
                    onClick={confirmCancelPatient}
                    disabled={!cancelReason.trim()}
                    className="flex-1 bg-red-600 hover:bg-red-700"
                  >
                    Confirm Cancel
                  </Button>
                  <Button onClick={closeCancelModal} variant="outline" className="flex-1 bg-transparent">
                    Close
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
