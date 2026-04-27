import { PatientModel } from "../../patient/models/patient.model"
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    CreateDateColumn,
    UpdateDateColumn,
    Index,
    OneToOne,
} from "typeorm"
import { DoctorModel } from "./doctor.model"
import { PatientPriority } from "../../nurse/models/nurse-patient.model"
import { DailyTokenModel } from "../../token/models/token.model"

export enum DoctorPatientStatus {
    WAITING = "waiting",
    IN_CONSULTATION = "in_consultation",
    COMPLETED = "completed",
    CANCELLED = "cancelled",
}

@Entity("doctor_patients")
export class DoctorPatientModel {
    @PrimaryGeneratedColumn("uuid")
    id: string

    @Column()
    patientId: string

    @ManyToOne(() => PatientModel)
    @JoinColumn()
    patient: PatientModel

    @Column()
    doctorId: string

    @ManyToOne(() => DoctorModel)
    @JoinColumn()
    doctor: DoctorModel

    @Column()
    @Index()
    tokenId: string

    @OneToOne(() => DailyTokenModel)
    @JoinColumn()
    token: DailyTokenModel

    @Column()
    assignedTime: Date

    // @Column({
    //     type: "enum",
    //     enum: DoctorPatientStatus,
    //     default: DoctorPatientStatus.WAITING,
    // })
    // status: DoctorPatientStatus

    @Column({ type: "enum", enum: PatientPriority, default: PatientPriority.NORMAL })
    @Index()
    priority: PatientPriority

    @Column({ nullable: true })
    consultationStartTime: Date

    @Column({ nullable: true })
    consultationEndTime: Date

    @Column({ type: "text", nullable: true })
    nurseNotes: string

    @CreateDateColumn()
    createdAt: Date

    @UpdateDateColumn()
    updatedAt: Date
}
