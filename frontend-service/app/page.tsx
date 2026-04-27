"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { X, User, UserCog, Stethoscope, Users, LogIn, Eye, EyeOff, TestTube, Radiation } from "lucide-react"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface LoginCredentials {
  username: string
  password: string
}

const NEXT_PUBLIC_API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL

export default function LandingPage() {
  const [showRoleModal, setShowRoleModal] = useState(false)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [selectedRole, setSelectedRole] = useState<string>("")
  const [selectedRoom, setSelectedRoom] = useState<string>("")
  const [credentials, setCredentials] = useState<LoginCredentials>({ username: "", password: "" })
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  const roles = [
    {
      id: "fde",
      title: "Front Desk Executive",
      description: "Patient registration and nurse assignment",
      icon: User,
      color: "bg-blue-500",
      route: "/fde",
    },
    {
      id: "nurse",
      title: "Nurse",
      description: "Patient queue and care management",
      icon: Users,
      color: "bg-green-500",
      route: "/nurse",
    },
    {
      id: "doctor",
      title: "Doctor",
      description: "Consultation and prescription",
      icon: Stethoscope,
      color: "bg-purple-500",
      route: "/doctor",
    },
    {
      id: "phlebotomist",
      title: "Phlebotomist",
      description: "Lab sample collection and processing",
      icon: TestTube,
      color: "bg-red-500",
      route: "/phlebotomist",
    },
    {
      id: "radiographer",
      title: "Radiographer",
      description: "Imaging collection and processing",
      icon: Radiation,
      color: "bg-blue-500",
      route: "/radiographer",
    },
  ]

  const rooms = [
    { id: "101", name: "Room 101" },
    { id: "102", name: "Room 102" },
    { id: "103", name: "Room 103" },
    { id: "104", name: "Room 104" },
    { id: "105", name: "Room 105" },
    { id: "106", name: "Room 106" },
  ]

  const handleRoleSelect = (roleId: string) => {
    setSelectedRole(roleId)
    setShowRoleModal(false)
    setShowLoginModal(true)
  }

  const handleLogin = async () => {
    if ((selectedRole === "nurse" || selectedRole === "doctor") && !selectedRoom) {
      toast({
        variant: "destructive",
        title: "Unit required",
        description: "Please select a room before logging in",
      })
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch(`http://localhost:5000/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedRole,
          username: credentials.username,
          password: credentials.password,
          room: selectedRoom,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        console.log(data)
        if(data?.error) {
          toast({
            variant: "destructive",
            title: "Not Found",
            description: data?.message,
          })
          setIsLoading(false)
          return false
        } else if (!data?.role) {
          toast({
            variant: "destructive",
            title: "Error",
            description: "Invalid credentials",
          })
          setIsLoading(false)
          return
        }

        // Store user info
        localStorage.setItem("userRole", data.role)
        localStorage.setItem("userName", data.username)
        localStorage.setItem("userId", data.id)
        localStorage.setItem("name", data.name)

        router.push(`/${data.role}`)
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Invalid credentials",
        })
      }
    } catch (error) {
      console.error("Login error:", error)
      toast({
        variant: "destructive",
        title: "Connection Error",
        description: "Unable to login",
      })
    }

    setIsLoading(false)
  }

  const closeModals = () => {
    setShowRoleModal(false)
    setShowLoginModal(false)
    setSelectedRole("")
    setSelectedRoom("")
    setCredentials({ username: "", password: "" })
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background Image */}
      <div
        className="absolute inset-0 bg-contain bg-center bg-no-repeat"
        style={{
          backgroundImage: "url('/praava-logo.png')",
        }}
      >
        <div className="absolute inset-0 bg-black/40" />
      </div>

      {/* Content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <div className="mb-8">
            <h1 className="text-6xl font-bold text-white mb-4 drop-shadow-lg">Praava CareHub</h1>
            <p className="text-xl text-white/90 mb-2 drop-shadow">Advanced Queue & Patient Care System</p>
            <p className="text-lg text-white/80 drop-shadow">Streamlined workflow for healthcare professionals</p>
          </div>

          <Button
            onClick={() => setShowRoleModal(true)}
            size="lg"
            className="bg-white/20 backdrop-blur-sm border border-white/30 text-white hover:bg-white/30 transition-all duration-300 text-lg px-8 py-6 rounded-xl shadow-2xl hover:scale-105"
          >
            <LogIn className="mr-3 h-6 w-6" />
            Access System
          </Button>

          {/* Quick Access to Dashboard */}
          <div className="mt-8">
            <Button
              onClick={() => router.push("/dashboard")}
              variant="outline"
              className="bg-white/10 backdrop-blur-sm border border-white/30 text-white hover:bg-white/20 transition-all duration-300"
            >
              <UserCog className="mr-2 h-4 w-4" />
              Live Dashboard
            </Button>
          </div>
        </div>
      </div>

      {/* Role Selection Modal */}
      {showRoleModal && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeModals} />
          <div className={`relative bg-white w-96 h-full shadow-2xl transform transition-transform duration-500 ease-out ${showRoleModal ? "translate-x-0" : "-translate-x-full"}`}>
            <div className="p-6 h-full flex flex-col overflow-hidden">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-gray-800">Select Your Role</h2>
                <Button variant="ghost" size="sm" onClick={closeModals} className="hover:bg-gray-100">
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="space-y-4 flex-1 overflow-y-auto pr-2">
                {roles.map((role) => {
                  const IconComponent = role.icon
                  return (
                    <Card
                      key={role.id}
                      className="cursor-pointer hover:shadow-lg transition-all duration-300 border-2 hover:border-blue-200"
                      onClick={() => handleRoleSelect(role.id)}
                    >
                      <CardContent className="p-6">
                        <div className="flex items-center space-x-4">
                          <div className={`${role.color} p-3 rounded-full text-white`}>
                            <IconComponent className="h-6 w-6" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg text-gray-800">{role.title}</h3>
                            <p className="text-gray-600 text-sm">{role.description}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeModals} />
          <div className={`relative bg-white rounded-2xl shadow-2xl w-full max-w-md transform transition-all duration-500 ${showLoginModal ? "scale-100 opacity-100" : "scale-95 opacity-0"}`}>
            <div className="p-8">
              <div className="text-center mb-6">
                <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                  {selectedRole === "fde" && <User className="h-8 w-8 text-blue-600" />}
                  {selectedRole === "nurse" && <Users className="h-8 w-8 text-green-600" />}
                  {selectedRole === "doctor" && <Stethoscope className="h-8 w-8 text-purple-600" />}
                  {selectedRole === "phlebotomist" && <TestTube className="h-8 w-8 text-red-600" />}
                  {selectedRole === "radiographer" && <Radiation className="h-8 w-8 text-red-600" />}
                </div>
                <h2 className="text-2xl font-bold text-gray-800">
                  {roles.find((r) => r.id === selectedRole)?.title} Login
                </h2>
                <p className="text-gray-600 mt-2">Enter your credentials to continue</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Username</label>
                  <Input
                    type="text"
                    placeholder="Enter username"
                    value={credentials.username}
                    onChange={(e) => setCredentials((prev) => ({ ...prev, username: e.target.value }))}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter password"
                      value={credentials.password}
                      onChange={(e) => setCredentials((prev) => ({ ...prev, password: e.target.value }))}
                      className="w-full pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                {/* Additional Dropdown for Nurse/Doctor */}
                {(selectedRole === "nurse" || selectedRole === "doctor") && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Select Room No</label>
                    <Select value={selectedRoom} onValueChange={setSelectedRoom}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select room" />
                      </SelectTrigger>
                      <SelectContent>
                        {rooms.map((room) => (
                          <SelectItem
                            key={room.id}
                            value={room.id}
                          >
                            {room.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                )}

                <Button
                  onClick={handleLogin}
                  disabled={!credentials.username || !credentials.password || isLoading}
                  className="w-full mt-6"
                >
                  {isLoading ? "Signing in..." : "Sign In"}
                </Button>
              </div>

              <div className="mt-6 text-center">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setShowLoginModal(false)
                    setShowRoleModal(true)
                  }}
                  className="text-sm text-gray-600 hover:text-gray-800"
                >
                  ← Back to role selection
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
