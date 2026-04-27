"use client"

import { useState, useEffect } from "react"
import { io, type Socket } from "socket.io-client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { UserCog, Stethoscope, FileText, Printer, ArrowLeft, User, Clock, Users, X, Coffee } from 'lucide-react'
import Link from "next/link"
import { useRouter } from 'next/navigation'
import { useToast } from "@/hooks/use-toast"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface Patient {
  id: string
  name: string
  phone: string
  timestamp: Date
  queueNumber: number
  priority: "normal" | "urgent" | "emergency"
  nurseAdvice?: string
}

interface Doctor {
  id: string
  name: string
  specialization: string
  isAvailable: boolean
  currentPatients: number
  maxPatients: number
  isOnBreak: boolean
  roomNo: string
  nameBangla: string
}

interface Token {
  id: string
  tokenNumber: string
  status: string
}

interface ServingPatient {
  patient: Patient
  token: Token
  doctor: Doctor
  startTime: Date
  nurseNotes: string
}

interface WaitingPatient {
  id: string
  token: { id: string, tokenNumber: string }
  patient: Patient
  assignedTime: Date
  nurseNotes?: string
  priority: string
}

interface Prescription {
  patientId: string
  doctorId: string
  chiefComplaints: string
  pastHistory: string
  examination: string
  diagnosis: string
  investigationIds: string[]
  medications: string
  instructions: string
  referredTo?: string
  nextVisit?: string
  createdAt: Date
}

interface DoctorQueueState {
  assignedPatients: ServingPatient[]
  waitingPatients: WaitingPatient[]
  completedCount: number
  doctorInfo: Doctor | null
}

const NEXT_PUBLIC_SOCKET_BASE_URL = process.env.NEXT_PUBLIC_SOCKET_BASE_URL;

export default function DoctorPanel() {
  const [socket, setSocket] = useState<Socket | null>(null)
  const [queueState, setQueueState] = useState<DoctorQueueState>({
    assignedPatients: [],
    waitingPatients: [],
    completedCount: 0,
    doctorInfo: null,
  })
  const [currentPatient, setCurrentPatient] = useState<ServingPatient | null>(null)
  const [prescription, setPrescription] = useState({
    chiefComplaints: "",
    pastHistory: "",
    examination: "",
    diagnosis: "",
    investigation: [] as string[],
    medications: "",
    instructions: "",
    referredTo: "",
    nextVisit: "",
  })
  const [isConnected, setIsConnected] = useState(false)
  const [userName, setUserName] = useState("")
  const [userId, setUserId] = useState("")
  const [isOnBreak, setIsOnBreak] = useState(false)
  const [isLoadingQueue, setIsLoadingQueue] = useState(true)
  const router = useRouter()
  const { toast } = useToast()
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([])
  const [investigations, setInvestigations] = useState<
    Array<{
      id: string
      name: string
      type: string
      price: number
    }>
  >([])

  const [investigationSearch, setInvestigationSearch] = useState("")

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
    const fetchInvestigations = async () => {
      try {
        const response = await fetch("http://localhost:5000/api/v1/investigations")
        if (response.ok) {
          const data = await response.json()
          setInvestigations(data.investigations)
        }
      } catch (error) {
        console.error("Failed to fetch investigations:", error)
      }
    }
    fetchInvestigations()
  }, [])

  useEffect(() => {
    // Check authentication
    const userRole = localStorage.getItem("userRole")
    const storedUserName = localStorage.getItem("name")
    const storedDoctorId = localStorage.getItem("userId")
    if (userRole !== "doctor") {
      router.push("/")
      return
    }
    setUserName(storedUserName || "Doctor")
    setUserId(storedDoctorId || "")

    // Initialize socket connection
    const newSocket = io(`http://localhost:5000`)
    setSocket(newSocket)

    newSocket.on("connect", () => {
      setIsConnected(true)
      // Request doctor-specific data
      if (!userId || !newSocket) return
      newSocket.emit("requestDoctorQueueUpdate", { userId })
      console.log("Socket connected")
    })

    newSocket.on("disconnect", () => {
      setIsConnected(false)
      console.log("Socket disconnected")
    })

    newSocket.on(`doctorQueueUpdated-${userId}`, (data: DoctorQueueState) => {
      console.log("Doctor queue updated:", data)
      setQueueState(data)
      setIsOnBreak(data.doctorInfo?.isOnBreak || false)

      // Update current patient if exists
      if (data.assignedPatients.length > 0) {
        setCurrentPatient(data.assignedPatients[0])
      } else {
        setCurrentPatient(null)
      }
      setTimeout(() => setIsLoadingQueue(false), 2000)

    })

    newSocket.on("specificPatientCalled", (servingPatient: ServingPatient) => {
      if (servingPatient && servingPatient.token && servingPatient.doctor) {
        const nameBangla = servingPatient.doctor.nameBangla
        const roomNo = servingPatient.doctor.roomNo
        const tokenNumber = servingPatient.token.tokenNumber
        speakInBangla(nameBangla, tokenNumber, roomNo)
        // const message = new SpeechSynthesisUtterance(
        //   `Token number ${tokenNumber}. Please come to room number ${roomNo}`
        // );
        // window.speechSynthesis.speak(message);
      }
    })

    newSocket.on("consultationCompleted", (message) => {
      toast({
        title: "Consultation Successful!",
        description: message,
        duration: 3000,
      })
    })

    newSocket.on("callSpecificPatientError", (error) => {
      console.error("Call specific patient error:", error)
    })

    newSocket.on("patientCancelledFromDoctor", (result) => {
      console.log("Patient cancelled from doctor queue:", result)
    })

    newSocket.on("cancelPatientError", (error) => {
      console.error("Cancel patient error:", error)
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
      } else {
        toast({
          title: "Logout action failed!",
          variant: "destructive",
        })
      }
    })

    return () => {
      newSocket.close()
    }
  }, [router, userId])

  const speakInBangla = (doctorName: string, tokenNumber: string, roomNo: string) => {
    // Create both Bangla and English text
    const banglaText = `আসসালামু আলাইকুম। টোকেন নম্বর হচ্ছে ${tokenNumber} । অনুগ্রহ করে ${doctorName}-এর কক্ষে যান । কক্ষ নম্বর হচ্ছে ${roomNo}`
    const englishText = `your token number is ${tokenNumber}. Please go to room number 9.`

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

  const cancelPatientFromQueue = (doctorPatientId: string) => {
    if (!socket || !queueState.doctorInfo) return

    socket.emit("cancelPatientFromDoctor", {
      doctorId: queueState.doctorInfo.id,
      doctorPatientId: doctorPatientId,
    })

    // Show success toast
    toast({
      title: "Patient Cancelled",
      description: "Patient has been successfully removed from your queue.",
      duration: 3000,
    })
  }

  const callNextPatient = () => {
    if (!socket || !queueState.doctorInfo) return
    socket.emit("callNextPatient", { doctorId: queueState.doctorInfo.id })
  }

  const callSpecificPatient = (doctorPatientId: string) => {
    if (!socket || !queueState.doctorInfo) return

    socket.emit("callSpecificPatient", {
      doctorId: queueState.doctorInfo.id,
      doctorPatientId: doctorPatientId,
    })
  }

  const completeConsultation = () => {
    if (!socket || !currentPatient) return

    const prescriptionData: Prescription = {
      patientId: currentPatient.patient.id,
      doctorId: currentPatient.doctor.id,
      ...prescription,
      investigationIds: prescription.investigation,
      createdAt: new Date(),
    }

    socket.emit("completeConsultation", {
      doctorId: currentPatient.doctor.id,
      patientId: currentPatient.patient.id,
      prescription: prescriptionData,
    })

    // Reset form
    setPrescription({
      chiefComplaints: "",
      pastHistory: "",
      examination: "",
      diagnosis: "",
      investigation: [],
      medications: "",
      instructions: "",
      referredTo: "",
      nextVisit: "",
    })
  }

  const addInvestigation = (investigationId: string) => {
    if (investigationId && !prescription.investigation.includes(investigationId)) {
      setPrescription({
        ...prescription,
        investigation: [...prescription.investigation, investigationId],
      })
      setInvestigationSearch("")
    }
  }

  const removeInvestigation = (index: number) => {
    setPrescription({
      ...prescription,
      investigation: prescription.investigation.filter((_, i) => i !== index),
    })
  }

  const toggleBreak = () => {
    if (!socket || !queueState.doctorInfo) return

    socket.emit("toggleDoctorBreak", {
      doctorId: queueState.doctorInfo.id,
      isOnBreak: !isOnBreak,
    })

    setIsOnBreak(!isOnBreak)

    // Show toast
    toast({
      title: isOnBreak ? "Back from Break" : "On Break",
      description: isOnBreak ? "You are now available for patients." : "You are now on break.",
      duration: 3000,
    })
  }

  const printPrescription = () => {
    if (!currentPatient) return

    const logoImg = new Image()
    logoImg.src = '/hospital-logo.png'
    
    logoImg.onload = () => {
      // Logo loaded successfully, proceed with printing
      generateAndPrintPrescription()
    }
    
    logoImg.onerror = () => {
      // Logo failed to load, still proceed with printing
      console.error('Logo failed to load, printing without logo')
      generateAndPrintPrescription()
    }
  }

  const generateAndPrintPrescription = () => {
    if (!currentPatient) return

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Medical Prescription - ${currentPatient.patient.name}</title>
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          body {
            font-family: 'Arial', sans-serif;
            background: white;
            font-size: 11px;
            line-height: 1.3;
          }
          
          .prescription-container {
            width: 210mm;
            height: 297mm;
            margin: 0 auto;
            background: white;
            padding: 10mm;
            display: flex;
            flex-direction: column;
          }
          
          /* Logo Section */
          .logo-section {
            text-align: center;
            padding: 8px;
            border: 2px solid #2c3e50;
            border-radius: 8px;
            margin-bottom: 8px;
          }
          
          .logo-section img {
            max-width: 700px;
            max-height: 70px;
            object-fit: contain;
          }
          
          /* Patient Info Row */
          .patient-info-row {
            display: grid;
            grid-template-columns: 2fr 1fr 1fr 1fr;
            gap: 10px;
            margin-bottom: 4px;
            padding-bottom: 6px;
            border-bottom: 2px solid #2c3e50;
          }
          
          .patient-info-row-2 {
            display: grid;
            grid-template-columns: 2fr 1fr 1fr 1fr;
            gap: 10px;
            margin-bottom: 8px;
            padding-bottom: 6px;
            border-bottom: 2px solid #2c3e50;
          }
          
          .info-field {
            display: flex;
            align-items: baseline;
            gap: 4px;
          }
          
          .info-field label {
            font-weight: 600;
            color: #2c3e50;
            white-space: nowrap;
            font-size: 10px;
          }
          
          .info-field .value {
            flex: 1;
            
            min-height: 16px;
            color: #34495e;
            font-size: 10px;
          }
          
          /* Main Content Layout */
          .main-content {
            display: grid;
            grid-template-columns: 320px 1fr;
            gap: 15px;
            flex: 1;
          }
          
          /* Left Column Sections */
          .left-column {
            border-right: 2px solid #2c3e50;
            padding-right: 10px;
            display: flex;
            flex-direction: column;
            gap: 6px;
          }
          
          .section {
            border-bottom: 1px solid #ddd;
            padding-bottom: 4px;
          }
          
          .section:last-child {
            border-bottom: none;
          }
          
          /* Remove all extra spacing from investigation list */
          .investigation-list {
            list-style: none;
            padding: 0;
            margin: 0;
          }
          
          .investigation-list li {
            margin: 0;
            padding: 0;
            line-height: 1.3;
          }
          
          /* Right Column - Prescription */
          .right-column {
            position: relative;
            padding-left: 10px;
          }
          
          .rx-container {
            display: flex;
            gap: 15px;
            align-items: flex-start;
          }
          
          .rx-symbol-large {
            font-size: 60px;
            font-weight: bold;
            color: #2c3e50;
            line-height: 1;
            flex-shrink: 0;
          }
          
          .medications-list {
            flex: 1;
            padding-top: 60px;
          }
          
          /* Medicine display - simple numbering with no parsing */
          .medication-item {
            margin-bottom: 6px;
            line-height: 1.4;
            color: #2c3e50;
            font-size: 11px;
          }
          
          /* Bottom Section */
          .bottom-section {
            display: flex;
            justify-content: space-between;
            margin-top: auto;
            padding-top: 15px;
            border-top: 1px solid #ddd;
          }
          
          .signature-area {
            flex: 1;
          }
          
          .signature-line {
            width: 180px;
            border-bottom: 1px solid #2c3e50;
            margin-bottom: 3px;
            height: 30px;
          }
          
          .doctor-details {
            text-align: right;
          }
          
          .doctor-name {
            font-weight: 600;
            font-size: 12px;
            color: #2c3e50;
            margin-bottom: 2px;
          }
          
          .doctor-designation {
            font-size: 10px;
            color: #34495e;
          }
          
          @media print {
            body {
              margin: 0;
              padding: 0;
            }
            .prescription-container {
              width: 100%;
              height: 100vh;
              margin: 0;
              padding: 10mm;
            }
            @page {
              margin: 0;
              size: A4;
            }
          }
        </style>
      </head>
      <body>
        <div class="prescription-container">
          <!-- Logo Section with Image -->
          <div class="logo-section">
            <img src="/header.png" alt="Hospital Logo" />
          </div>
          
          <!-- Patient Information Row 1 -->
          <div class="patient-info-row">
            <div class="info-field">
              <label>Patient Name:</label>
              <div class="value">${currentPatient.patient.name}</div>
            </div>
            <div class="info-field">
              <label>Age:</label>
              
            </div>
            <div class="info-field">
              <label>Sex:</label>
              
            </div>
            <div class="info-field">
              <label>Date:</label>
              <div class="value">${new Date().toLocaleDateString()}</div>
            </div>
          </div>
          
          <!-- Patient Information Row 2 -->
          <div class="patient-info-row-2">
            <div class="info-field">
              <label>PHBL:</label>
              <div class="value">${currentPatient.patient.phone}</div>
            </div>
            <div class="info-field"></div>
            <div class="info-field"></div>
            <div class="info-field"></div>
          </div>
          
          <!-- Main Content -->
          <div class="main-content">
            <!-- Left Column -->
            <div class="left-column">
              ${prescription.chiefComplaints ? `
              <div class="section">
                <div class="section-title"><b>Chief complaints:</b></div>
                <div class="section-content">${prescription.chiefComplaints}</div>
              </div>
              ` : ''}
              
              ${prescription.pastHistory ? `
              <div class="section">
                <div class="section-title"><b>Past history:</b></div>
                <div class="section-content">${prescription.pastHistory}</div>
              </div>
              ` : ''}
              
              ${prescription.examination ? `
              <div class="section">
                <div class="section-title"><b>Examination:</b></div>
                <div class="section-content">${prescription.examination}</div>
              </div>
              ` : ''}
              
              ${prescription.diagnosis ? `
              <div class="section">
                <div class="section-title"><b>Diagnosis:</b></div>
                <div class="section-content">${prescription.diagnosis}</div>
              </div>
              ` : ''}
              
              ${prescription.investigation.length > 0 ? `
              <div class="section">
                <div class="section-title"><b>Investigation:</b></div>
                <ul class="investigation-list">
                  ${prescription.investigation
                    .map((invId, index) => {
                      const inv = investigations.find((i) => i.id === invId)
                      return `<li>${index + 1}. ${inv?.name || "Unknown"}</li>`
                    })
                    .join("")}
                </ul>
              </div>
              ` : ''}
              
              ${prescription.instructions || prescription.nextVisit ? `
              <div class="section">
                <div class="section-title"><b>Advice:</b></div>
                <div class="section-content">${prescription.instructions || ''}${prescription.nextVisit ? `\nNext Visit: ${prescription.nextVisit}` : ''}</div>
              </div>
              ` : ''}

              ${prescription.referredTo ? `
              <div class="section">
                <div class="section-title"><b>Referred To:</b></div>
                <div class="section-content">${prescription.referredTo}</div>
              </div>
              ` : ''}
            </div>
            
            <!-- Right Column - Prescription -->
            <div class="right-column">
              <div class="rx-container">
                <div class="rx-symbol-large">℞</div>
                <div class="medications-list">
                  ${prescription.medications ? (() => {
                    const lines = prescription.medications.split('\n').filter(line => line.trim());
                    return lines.map((line, index) => 
                      `<div class="medication-item">${line.trim()}</div>`
                    ).join('');
                  })() : ''}
                </div>
              </div>
            </div>
          </div>
          
          <!-- Bottom Section -->
          <div class="bottom-section">
            <div class="signature-area">
              <div class="signature-line"></div>
              <div style="font-size: 9px; color: #34495e;">Signature & Date</div>
            </div>
            <div class="doctor-details">
              <div class="doctor-name">Doctor's name: ${currentPatient.doctor.name}</div>
              <div class="doctor-designation">Designation: ${currentPatient.doctor.specialization}</div>
            </div>
          </div>
        </div>
      </body>
      </html>
    `

    const printWindow = window.open("", "_blank")
    if (printWindow) {
      printWindow.document.write(printContent)
      printWindow.document.close()
      
      printWindow.onload = () => {
        setTimeout(() => {
          printWindow.print()
        }, 500)
      }
    }
  }

  const handleLogout = () => {
    if (!socket || !userId) return
      socket.emit("requestLogout", {
        userId: userId,
        userRole: 'doctor'
    })
  }

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getServiceDuration = (startTime: Date) => {
    const now = new Date()
    const diff = now.getTime() - new Date(startTime).getTime()
    const minutes = Math.floor(diff / 60000)
    return `${minutes}m`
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-100 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center gap-3">
              <UserCog className="h-10 w-10 text-purple-600" />
              Doctor Panel
            </h1>
            <p className="text-gray-600">
              {queueState.doctorInfo
                ? `${queueState.doctorInfo.name} - ${queueState.doctorInfo.specialization}`
                : "Loading..."}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="font-semibold text-gray-800">Welcome, {userName}</p>
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${isConnected ? "bg-green-500" : "bg-red-500"}`} />
                <span className="text-sm text-gray-600">{isConnected ? "Connected" : "Disconnected"}</span>
              </div>
            </div>
            <Link href="/">
              <Button variant="outline" className="flex items-center gap-2 bg-transparent">
                <ArrowLeft className="h-4 w-4" />
                Back to Home
              </Button>
            </Link>
            <Button
              onClick={handleLogout}
              variant="outline"
              className="flex items-center gap-2 bg-transparent text-red-600 border-red-200 hover:bg-red-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Current Patient */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Stethoscope className="h-5 w-5" />
                Current Patient
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {currentPatient ? (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="default">#{currentPatient.token.tokenNumber}</Badge>
                    <span className="text-sm text-gray-500">{getServiceDuration(currentPatient.startTime)}</span>
                  </div>
                  <h3 className="font-semibold text-lg">{currentPatient.patient.name}</h3>
                  <p className="text-gray-600 text-sm">{currentPatient.patient.phone}</p>
                  <p className="text-xs text-gray-500 mt-1">Started: {formatTime(currentPatient.startTime)}</p>
                  {currentPatient.nurseNotes && (
                    <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded">
                      <h4 className="font-medium text-green-800 text-sm mb-1">Nursing Notes:</h4>
                      <p className="text-green-700 text-xs">{currentPatient.nurseNotes}</p>
                    </div>
                  )}
                  {currentPatient.nurseNotes && (
                    <div className="mt-3 p-3 bg-yellow-50 border border-green-200 rounded">
                      <h4 className="font-medium text-green-800 text-sm mb-1">Previous History:</h4>
                      <p className="text-green-700 text-xs">{currentPatient.nurseNotes}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <User className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm mb-3">No patient in consultation</p>
                  <Button
                    onClick={callNextPatient}
                    disabled={!isConnected || queueState.waitingPatients.length === 0}
                    className="bg-purple-600 hover:bg-purple-700"
                  >
                    Call Next Patient
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Prescription Form */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Prescription & Consultation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {currentPatient ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Chief Complaints</label>
                      <Textarea
                        placeholder="Enter chief complaints..."
                        value={prescription.chiefComplaints}
                        onChange={(e) => setPrescription({ ...prescription, chiefComplaints: e.target.value })}
                        rows={2}
                        className="text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Past History</label>
                      <Textarea
                        placeholder="Enter past history..."
                        value={prescription.pastHistory}
                        onChange={(e) => setPrescription({ ...prescription, pastHistory: e.target.value })}
                        rows={2}
                        className="text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Examination</label>
                      <Textarea
                        placeholder="Enter examination findings..."
                        value={prescription.examination}
                        onChange={(e) => setPrescription({ ...prescription, examination: e.target.value })}
                        rows={2}
                        className="text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Diagnosis</label>
                      <Textarea
                        placeholder="Enter diagnosis..."
                        value={prescription.diagnosis}
                        onChange={(e) => setPrescription({ ...prescription, diagnosis: e.target.value })}
                        rows={2}
                        className="text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Investigation</label>
                    <div className="relative">
                      <Input
                        type="text"
                        placeholder="Type to search investigations..."
                        value={investigationSearch}
                        onChange={(e) => setInvestigationSearch(e.target.value)}
                        className="text-sm"
                      />
                      {investigationSearch && (
                        <div className="absolute z-10 w-full mt-1 bg-white border rounded-md shadow-lg max-h-48 overflow-y-auto">
                           {investigations
                            .filter((option) => option.name.toLowerCase().includes(investigationSearch.toLowerCase()))
                            .map((option) => (
                            <div
                              key={option.id}
                              className="px-3 py-2 hover:bg-blue-50 cursor-pointer text-sm"
                              onClick={() => addInvestigation(option.id)}
                            >
                              {/* {option} */}
                            <div className="flex justify-between items-center">
                                  <span>{option.name}</span>
                                  <span className="text-xs text-gray-500">
                                    {option.type === "lab" ? "Lab" : "Imaging"} - ৳{option.price}
                                  </span>
                                </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    {prescription.investigation.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {prescription.investigation.map((invId, index) => {
                          const inv = investigations.find((i) => i.id === invId)
                          return (
                          <div
                            key={index}
                            className="flex items-center justify-between bg-blue-50 px-2 py-1 rounded text-xs"
                          >
                            <span>
                              {index + 1}. {inv?.name || "Unknown"}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeInvestigation(index)}
                              className="h-5 w-5 p-0"
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                         )
                        })}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Medications</label>
                      <Textarea
                        placeholder="Enter medications and dosage (one per line)..."
                        value={prescription.medications}
                        onChange={(e) => setPrescription({ ...prescription, medications: e.target.value })}
                        rows={3}
                        className="text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Advice</label>
                      <Textarea
                        placeholder="Enter advice for the patient..."
                        value={prescription.instructions}
                        onChange={(e) => setPrescription({ ...prescription, instructions: e.target.value })}
                        rows={3}
                        className="text-sm"
                      />
                    </div>
                  </div>

                  {/* <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Next Visit</label>
                    <Input
                      placeholder="e.g., After 1 week..."
                      value={prescription.nextVisit}
                      onChange={(e) => setPrescription({ ...prescription, nextVisit: e.target.value })}
                      className="text-sm"
                    />
                  </div> */}

                  <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Referred To</label>
                      <Select
                        value={prescription.referredTo}
                        onValueChange={(value) => setPrescription({ ...prescription, referredTo: value })}
                      >
                        <SelectTrigger className="text-sm">
                          <SelectValue placeholder="Select refer" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Admin">Admin</SelectItem>
                          <SelectItem value="Pharmacy">Pharmacy</SelectItem>
                          <SelectItem value="Ward">Ward</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  

                  <div className="flex gap-3 pt-2">
                    <Button
                      onClick={() => {
                        printPrescription()
                        completeConsultation()
                      }}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-sm h-9"
                      disabled={!prescription.diagnosis.trim()}
                    >
                      <Printer className="h-4 w-4 mr-2" />
                      Print & Complete
                    </Button>
                    <Button
                      onClick={completeConsultation}
                      variant="outline"
                      className="flex-1 bg-transparent text-sm h-9"
                      disabled={!prescription.diagnosis.trim()}
                    >
                      Complete Only
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>No patient in consultation</p>
                  <p className="text-sm">Call a patient to start consultation</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Queue Status */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          {/* Waiting Queue */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                My Queue ({queueState.waitingPatients.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingQueue ? (
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="p-3 bg-gray-100 rounded-lg animate-pulse">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="h-5 w-12 bg-gray-300 rounded" />
                          <div className="w-3 h-3 bg-gray-300 rounded-full" />
                        </div>
                        <div className="h-4 w-8 bg-gray-300 rounded" />
                      </div>
                      <div className="h-5 w-32 bg-gray-300 rounded mb-1" />
                      <div className="h-4 w-24 bg-gray-300 rounded mb-2" />
                      <div className="flex gap-2 mt-3">
                        <div className="flex-1 h-8 bg-gray-300 rounded" />
                        <div className="flex-1 h-8 bg-gray-300 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : queueState.waitingPatients.length > 0 ? (
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {queueState.waitingPatients.map((waitingPatient, index) => (
                    <div key={waitingPatient.id} className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">#{waitingPatient.token.tokenNumber}</Badge>
                          <div
                            className={`w-3 h-3 rounded-full ${getPriorityColor(waitingPatient.priority)}`}
                          />
                          {/* <span className="text-sm font-medium">#{index + 1}</span> */}
                          {waitingPatient.priority === "emergency" && (
                            <Badge className="bg-red-500 text-white text-xs px-1 py-0 ml-1">🚨 EMERGENCY</Badge>
                          )}
                        </div>
                        <span className="text-xs text-gray-500">{getWaitingTime(waitingPatient.assignedTime)}</span>
                      </div>
                      <h4 className="font-medium">{waitingPatient.patient.name}</h4>
                      <p className="text-sm text-gray-600">{waitingPatient.patient.phone}</p>
                      {waitingPatient.nurseNotes && (
                        <p className="text-xs text-green-600 mt-1 truncate">Notes: {waitingPatient.nurseNotes}</p>
                      )}
                      {/* Action Buttons */}
                      <div className="flex gap-2 mt-3">
                        <Button
                          onClick={() => callSpecificPatient(waitingPatient.id)}
                          disabled={!isConnected || !!currentPatient}
                          size="sm"
                          className="flex-1 h-8 text-xs bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white border-0 shadow-md hover:shadow-lg transition-all duration-200"
                        >
                          <User className="h-3 w-3 mr-1" />
                          Call Now
                        </Button>
                        <Button
                          onClick={() => cancelPatientFromQueue(waitingPatient.id)}
                          disabled={!isConnected}
                          size="sm"
                          variant="outline"
                          className="flex-1 h-8 text-xs bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white border-0 shadow-md hover:shadow-lg transition-all duration-200"
                        >
                          <X className="h-3 w-3 mr-1" />
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p className="text-sm">No patients in queue</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Doctor Stats */}
          <Card>
            <CardHeader>
              <CardTitle>Today's Statistics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Completed</span>
                <span className="font-semibold text-green-600">{queueState.completedCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">In Queue</span>
                <span className="font-semibold text-yellow-600">{queueState.waitingPatients.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Current Load</span>
                <span className="font-semibold text-blue-600">
                  {queueState.doctorInfo?.currentPatients || 0}/{queueState.doctorInfo?.maxPatients || 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Status</span>
                <Badge variant={queueState.doctorInfo?.isAvailable ? "default" : "secondary"}>
                  {queueState.doctorInfo?.isAvailable ? "Available" : "Busy"}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                onClick={toggleBreak}
                disabled={!isConnected || !!currentPatient}
                className={`w-full ${isOnBreak ? "bg-green-600 hover:bg-green-700" : "bg-orange-600 hover:bg-orange-700"}`}
              >
                <Coffee className="h-4 w-4 mr-2" />
                {isOnBreak ? "Back from Break" : "Take Break"}
              </Button>
              <Button
                onClick={printPrescription}
                disabled={!currentPatient}
                variant="outline"
                className="w-full bg-transparent"
              >
                <Printer className="h-4 w-4 mr-2" />
                View Prescription
              </Button>
              <Link href="/dashboard" className="block">
                <Button variant="outline" className="w-full bg-transparent">
                  View Live Dashboard
                </Button>
              </Link>
              <Link href="/fde/prescriptions" className="block">
                <Button variant="outline" className="w-full bg-transparent">
                  View All Prescriptions
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
