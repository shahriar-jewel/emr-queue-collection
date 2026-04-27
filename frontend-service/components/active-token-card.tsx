"use client"

import { Card } from "@/components/ui/card"

interface ActiveTokenCardProps {
  tokenNumber: number
  patientName: string
  appointmentTime: Date
  isSelected: boolean
  onClick: () => void
}

export function ActiveTokenCard({
  tokenNumber,
  patientName,
  appointmentTime,
  isSelected,
  onClick,
}: ActiveTokenCardProps) {
  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  return (
    <Card
      onClick={onClick}
      className={`cursor-pointer transition-colors duration-200 w-[100px] h-[40px] ${
        isSelected
          ? "bg-gradient-to-br from-blue-300 to-blue-400 border-blue-500"
          : "bg-gradient-to-br from-blue-100 to-blue-200 border-blue-300"
      }`}
    >
      <div className="p-1.5 h-full flex flex-col justify-center">
        <div className="text-center space-y-0">
          <div className="text-[10px] font-bold leading-none text-gray-800">
            T{tokenNumber.toString().padStart(3, "0")}
          </div>
          <div className="text-[8px] font-medium truncate leading-tight text-gray-700">{patientName}</div>
          <div className="text-[8px] text-gray-600 leading-tight">{formatTime(appointmentTime)}</div>
        </div>
      </div>
    </Card>
  )
}
