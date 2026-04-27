import { PatientModel } from "../../patient/models/patient.model"
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm"

export enum TokenStatus {
    ACTIVE = "active",
    TIME_OVER = "time_over",
    COMPLETED = "completed",
    CANCELLED = "cancelled",
    WAITING = "waiting",
    IN_CARE = "in_care",
    IN_DOCTOR_QUEUE = "in_doctor_queue",
    IN_SERVING = "in_serving",
}

@Entity("daily_tokens")
export class DailyTokenModel {
    @PrimaryGeneratedColumn('uuid')
    id: string

    @Column({ type: "varchar" })
    patientId: string

    @Column()
    tokenNumber: number

    @Column()
    phbl: string

    @Column()
    appointmentTime: Date

    @Column({ type: "date" })
    tokenDate: string

    @Column({
        type: "enum",
        enum: TokenStatus,
        default: TokenStatus.ACTIVE,
    })
    status: TokenStatus

    @ManyToOne(() => PatientModel, (patient) => patient.tokens)
    @JoinColumn()
    patient: PatientModel

    @Column({ default: false })
    attendance: boolean

    @Column({ default: false })
    assignedToQueue: boolean

    @Column({ type: "varchar", nullable: true })
    cancelReason: string

    @CreateDateColumn()
    createdAt: Date

    @Column({ type: "timestamp", nullable: true })
    updatedAt: Date
}
