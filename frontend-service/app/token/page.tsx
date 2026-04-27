"use client"

import { useState, useRef, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Search, Printer, User, Clock, Calendar, Phone, MapPin, RefreshCw } from 'lucide-react'
import { toast } from "@/hooks/use-toast"
import { io, type Socket } from "socket.io-client"
import { useRouter } from 'next/navigation'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

const NEXT_PUBLIC_SOCKET_BASE_URL = process.env.NEXT_PUBLIC_SOCKET_BASE_URL;
const NEXT_PUBLIC_API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

interface Patient {
  id: string
  phbl: string
  name: string
  phone: string
  email?: string
  dob?: number
  address?: string
  createdAt: Date
}

interface TokenData {
  tokenNumber: string
  patient: Patient
  appointmentTime: string
  estimatedWaitTime: string
  isNewToken: boolean
  previousTokenStatus?: string
}

export default function TokenCollection() {
  const [search, setSearch] = useState("")
  const [patient, setPatient] = useState<Patient | null>(null)
  const [tokenData, setTokenData] = useState<TokenData | null>(null)
  const [isSearching, setIsSearching] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const tokenRef = useRef<HTMLDivElement>(null)
  const [isTokenPrinted, setIsTokenPrinted] = useState(false)
  const [socket, setSocket] = useState<Socket | null>(null)
  const router = useRouter()
  const [showSuccessDialog, setShowSuccessDialog] = useState(false)

  useEffect(() => {
    const newSocket = io(`http://localhost:5000`)
    setSocket(newSocket)
    newSocket.on("connect", () => {
      newSocket.emit("requestActiveTokens")
    })
    return () => {
      newSocket.close()
    }
  }, [router, toast]);

  const searchPatient = async () => {
    if (!search.trim()) {
      toast({
        title: "Error",
        description: "Please enter a Patient search criteria",
        variant: "destructive",
      })
      return
    }

    setIsSearching(true)
    try {
      const response = await fetch(`http://localhost:5000/api/v1/token/search-patient/${search.trim()}`)

      if (response.ok) {
        const data = await response.json()
        setPatient(data.patient)
        setIsTokenPrinted(false)
        setTokenData(null)
        toast({
          title: "Patient Found",
          description: `Found patient: ${data.patient.name}`,
        })
      } else {
        const error = await response.json()
        setPatient(null)
        setTokenData(null)
        toast({
          title: "Patient Not Found",
          description: error.error || "Please check the Patient ID and try again",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Search error:", error)
      toast({
        title: "Connection Error",
        description: "Unable to connect to server. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSearching(false)
    }
  }

  const generateToken = async () => {
    if (!patient || !socket) return

    setIsGenerating(true)
    try {
      const response = await fetch(`http://localhost:5000/api/v1/token/generate-token`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phbl: patient.phbl }),
      })

      if (response.ok) {
        const data = await response.json()
        setTokenData(data)
        socket.emit("requestActiveTokens")

        setShowSuccessDialog(true)
        setTimeout(() => {
          window.location.reload();
        }, 20000)
      } else {
        const error = await response.json()
        toast({
          title: "Token Generation Failed",
          description: error.error || "Unable to generate token",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Token generation error:", error)
      toast({
        title: "Connection Error",
        description: "Unable to connect to server. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const calculateAge = (dob: any) => {
    const birthDate = new Date(dob);
    const today = new Date();

    let age = today.getFullYear() - birthDate.getFullYear();

    const monthDiff = today.getMonth() - birthDate.getMonth();
    const dayDiff = today.getDate() - birthDate.getDate();

    if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
      age--;
    }

    return age;
  };


  const printToken = () => {
    if (!tokenData) return

    const printWindow = window.open("", "_blank")
    if (!printWindow) return

    const appointmentDateTime = new Date(tokenData.appointmentTime).toLocaleString("bn-BD", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      hour12: true
    });

    const printContent = `
        <!DOCTYPE html>
        <html lang="bn">
            <head>
            <meta charset="UTF-8" />
            <title>রোগী টোকেন - ${tokenData.tokenNumber}</title>
            <style>
                body {
                font-family: 'Noto Sans Bengali', 'SolaimanLipi', sans-serif;
                margin: 0;
                padding: 20px;
                background: white;
                }
                .token {
                width: 300px;
                margin: 0 auto;
                border: 2px dashed #333;
                padding: 20px;
                text-align: center;
                background: white;
                }
                .header {
                border-bottom: 1px solid #333;
                padding-bottom: 10px;
                margin-bottom: 15px;
                }
                .hospital-name {
                font-size: 18px;
                font-weight: bold;
                margin-bottom: 5px;
                }
                .token-number {
                font-size: 24px;
                font-weight: bold;
                background: #000;
                color: white;
                padding: 8px;
                margin: 10px 0;
                border-radius: 4px;
                }
                .patient-info {
                text-align: left;
                margin: 15px 0;
                }
                .info-row {
                margin: 8px 0;
                display: flex;
                justify-content: space-between;
                }
                .label {
                font-weight: bold;
                }
                .appointment-time {
                background: #f0f0f0;
                padding: 10px;
                margin: 15px 0;
                border-radius: 4px;
                text-align: center;
                }
                .footer {
                border-top: 1px solid #333;
                padding-top: 10px;
                margin-top: 15px;
                font-size: 12px;
                }
                .status-info {
                background: #e3f2fd;
                padding: 8px;
                margin: 10px 0;
                border-radius: 4px;
                font-size: 11px;
                }
                @media print {
                body { margin: 0; padding: 10px; }
                .token { border: 2px solid #333; }
                }
            </style>
            </head>
            <body>
            <div class="token">
                <div class="header">
                    <div class="hospital-name">PRAAVA HEALTH</div>
                    <div>রোগীর টোকেন</div>
                </div>

                <div class="token-number">
                    টোকেন: ${tokenData.tokenNumber}
                </div>

                ${tokenData.isNewToken && tokenData.previousTokenStatus === "time_over"
        ? '<div class="status-info">নতুন টোকেন - পূর্ববর্তী অ্যাপয়েন্টমেন্ট সময় শেষ হয়েছে</div>'
        : tokenData.isNewToken
          ? '<div class="status-info">নতুন টোকেন</div>'
          : '<div class="status-info">সক্রিয় টোকেন</div>'
      }

                <div class="patient-info">
                <div class="info-row">
                    <span class="label">রোগী আইডি:</span>
                    <span>${tokenData.patient.phbl}</span>
                </div>
                <div class="info-row">
                    <span class="label">নাম:</span>
                    <span>${tokenData.patient.name}</span>
                </div>
                <div class="info-row">
                    <span class="label">ফোন:</span>
                    <span>${tokenData.patient.phone}</span>
                </div>
                
                </div>

                <div class="appointment-time">
                    <div>আনুমানিক অ্যাপয়েন্টমেন্ট সময়</div>
                    <div style="font-size: 16px; margin-top: 5px;"><strong>${appointmentDateTime}</strong></div>
                    <div style="margin-top: 5px;">প্রতীক্ষা সময়: ${tokenData.estimatedWaitTime}</div>
                </div>

                <div class="footer">
                    <div>উৎপন্ন হয়েছে: ${new Date().toLocaleString("bn-BD")}</div>
                    <div>অনুগ্রহ করে এই টোকেনটি সংরক্ষণ করুন</div>
                    <div>গাইডকে আপনার টোকেনটি দেখান।</div>
                </div>
            </div>
            </body>
        </html>
        `

    printWindow.document.write(printContent)
    printWindow.document.close()
    printWindow.focus()
    printWindow.print()

    setIsTokenPrinted(true)

    printWindow.close()
  }

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case "emergency":
        return "bg-red-500 hover:bg-red-500"
      case "urgent":
        return "bg-orange-500 hover:bg-orange-500"
      default:
        return "bg-green-500 hover:bg-green-500"
    }
  }

  const getTokenStatusInfo = () => {
    if (!tokenData) return null

    if (tokenData.isNewToken && tokenData.previousTokenStatus === "time_over") {
      return {
        icon: <RefreshCw className="h-5 w-5 text-orange-600" />,
        text: "New Token Generated - Previous appointment time was over",
        bgColor: "bg-orange-50 border-orange-200",
        textColor: "text-orange-800",
      }
    } else if (tokenData.isNewToken) {
      return {
        icon: <Calendar className="h-5 w-5 text-green-600" />,
        text: "নতুন টোকেন তৈরি হয়েছে",
        bgColor: "bg-green-50 border-green-200",
        textColor: "text-green-800",
      }
    } else {
      return {
        icon: <Clock className="h-5 w-5 text-blue-600" />,
        text: "Active Token Retrieved",
        bgColor: "bg-blue-50 border-blue-200",
        textColor: "text-blue-800",
      }
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center justify-center gap-3">
            <User className="h-10 w-10 text-blue-600" />
            টোকেন সংগ্রহ / Token Collection
          </h1>
          <p className="text-gray-600 text-lg">আপনার অ্যাপয়েন্টমেন্ট টোকেন সংগ্রহ করুন</p>
        </div>

        {/* Search Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              কর্মচারী আইডি/ফোন/PHBL ব্যবহার করে টোকেন সংগ্রহ করুন
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <div className="flex-1">
                <Input
                  placeholder="রোগী অনুসন্ধানের মানদণ্ড লিখুন (যেমন: PHBL, ফোন বা কর্মচারী আইডি)"
                  value={search}
                  onChange={(e) => setSearch(e.target.value.toUpperCase())}
                  onKeyPress={(e) => e.key === "Enter" && searchPatient()}
                  className="text-lg"
                />
              </div>
              <Button onClick={searchPatient} disabled={isSearching} className="px-8">
                {isSearching ? (
                  <>
                    <Search className="h-4 w-4 mr-2 animate-spin" />
                    Searching...
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4 mr-2" />
                    অনুসন্ধান
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Patient Information */}
        {patient && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                রোগীর তথ্য
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-lg px-3 py-1">
                      {patient.phbl}
                    </Badge>
                  </div>

                  <div>
                    <h3 className="text-2xl font-bold text-gray-800">{patient.name}</h3>
                  </div>

                  <div className="flex items-center gap-2 text-gray-600">
                    <Phone className="h-4 w-4" />
                    <span>{patient.phone}</span>
                  </div>

                  {patient.email && (
                    <div className="flex items-center gap-2 text-gray-600">
                      <span>📧</span>
                      <span>{patient.email}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  {patient.dob && (
                    <div className="flex items-center gap-2 text-gray-600">
                      <span>🎂</span>
                      <span>Age: {calculateAge(patient.dob)} years</span>
                    </div>
                  )}

                  {patient.address && (
                    <div className="flex items-center gap-2 text-gray-600">
                      <MapPin className="h-4 w-4" />
                      <span>{patient.address}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar className="h-4 w-4" />
                    <span>Registered: {new Date(patient.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              <Separator className="my-6" />

              <div className="text-center">
                <Button
                  onClick={generateToken}
                  disabled={
                    Boolean(isGenerating) ||
                    (Boolean(tokenData) && isTokenPrinted === false)
                  }
                  size="lg"
                  className="px-8 py-3 text-lg"
                >
                  {isGenerating ? (
                    <>
                      <Clock className="h-5 w-5 mr-2 animate-spin" />
                      Generating Token...
                    </>
                  ) : tokenData && !isTokenPrinted ? (
                    <>
                      <Calendar className="h-5 w-5 mr-2" />
                      Token Generated - Please Print
                    </>
                  ) : (
                    <>
                      <Calendar className="h-5 w-5 mr-2" />
                      টোকেন তৈরি করুন
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Token Information */}
        {tokenData && (
          <Card ref={tokenRef} className="border-2 border-blue-200 bg-blue-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-800">
                <Calendar className="h-5 w-5" />
                রোগীর তথ্য
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center space-y-6">
                {(() => {
                  const statusInfo = getTokenStatusInfo()
                  return statusInfo ? (
                    <div
                      className={`flex items-center justify-center gap-2 p-3 rounded-lg border ${statusInfo.bgColor} ${statusInfo.textColor}`}
                    >
                      {statusInfo.icon}
                      <span className="font-medium">{statusInfo.text}</span>
                    </div>
                  ) : null
                })()}

                <div className="bg-white rounded-lg p-6 border-2 border-dashed border-blue-300">
                  <div className="text-4xl font-bold text-blue-600 mb-2">টোকেন: {tokenData.tokenNumber}</div>
                  <div className="text-lg text-gray-700 mb-4">{tokenData.patient.name}</div>

                  <Separator className="my-4" />

                  <div className="space-y-3">
                    <div className="flex items-center justify-center gap-2 text-lg">
                      <Clock className="h-5 w-5 text-blue-600" />
                      <span className="font-semibold">আনুমানিক অ্যাপয়েন্টমেন্ট সময়:</span>
                    </div>
                    <div className="text-2xl font-bold text-blue-800">{tokenData.appointmentTime}</div>
                    <div className="text-gray-600">আনুমানিক অপেক্ষার সময়: {tokenData.estimatedWaitTime}</div>
                  </div>
                </div>

                <Button onClick={printToken} size="lg" className="px-8 py-3 text-lg bg-green-600 hover:bg-green-700">
                  <Printer className="h-5 w-5 mr-2" />
                  টোকেন প্রিন্ট করুন
                </Button>

                <div className="text-sm text-gray-600 bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                  <p className="font-semibold mb-2">গুরুত্বপূর্ণ নির্দেশাবলী:</p>
                  <ul className="text-left space-y-1">
                    <li>• অনুগ্রহ করে এই টোকেনটি নিরাপদে রাখুন</li>
                    <li>• আপনার অ্যাপয়েন্টমেন্ট সময়ের কমপক্ষে ১৫ মিনিট আগে উপস্থিত হন</li>
                    <li>• যখন আপনার নম্বর ঘোষণা করা হবে, তখন এই টোকেনটি প্রদর্শন করুন</li>
                    <li>• অপেক্ষার সময় আনুমানিক এবং পরিবর্তনশীল হতে পারে</li>
                    {tokenData.previousTokenStatus === "time_over" && (
                      <li className="text-orange-600 font-medium">
                        • This is a new token as your previous appointment time was over
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <AlertDialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-center text-2xl text-green-600 flex items-center justify-center gap-2">
              <Calendar className="h-8 w-8" />
              টোকেন সফলভাবে তৈরি হয়েছে!
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center space-y-4 pt-4">
              {tokenData && (
                <>
                  <div className="bg-blue-50 p-4 rounded-lg border-2 border-blue-200">
                    <p className="text-3xl font-bold text-blue-600 mb-2">
                      টোকেন: {tokenData.tokenNumber}
                    </p>
                    <div className="text-sm text-gray-600 mb-1">Token Number</div>
                  </div>
                  
                  <div className="bg-green-50 p-4 rounded-lg border-2 border-green-200">
                    <p className="text-lg font-semibold text-green-700 mb-1">
                      {new Date(tokenData.appointmentTime).toLocaleString("bn-BD", {
                          weekday: "long",
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                          hour: "numeric",
                          minute: "numeric",
                          hour12: true
                        })}
                    </p>
                    <div className="text-sm text-gray-600">Appointment Time</div>
                  </div>
                </>
              )}
              
              <p className="text-gray-700 font-medium text-base">
                অনুগ্রহ করে আপনার মোবাইল ফোনে টোকেন নম্বর এবং অ্যাপয়েন্টমেন্ট সময় চেক করুন
              </p>
              <p className="text-sm text-gray-500">
                Please check token number and appointment time on your mobile phone
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction 
              className="w-full text-lg py-6"
              onClick={() => {
                setShowSuccessDialog(false)
                window.location.reload()
              }}
            >
              ঠিক আছে / OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
