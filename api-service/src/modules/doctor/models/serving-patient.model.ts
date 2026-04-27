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
import { DailyTokenModel } from "../../token/models/token.model"

export enum ServingStatus {
    ACTIVE = "active",
    COMPLETED = "completed",
}

@Entity("serving_patients")
export class ServingPatientModel {
    @PrimaryGeneratedColumn("uuid")
    id: string

    @Column()
    @Index()
    patientId: string

    @ManyToOne(() => PatientModel)
    @JoinColumn()
    patient: PatientModel

    @Column()
    @Index()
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

    @Column({ type: "timestamp" })
    startTime: Date

    @Column({ type: "timestamp", nullable: true })
    endTime?: Date

    @Column({ type: "enum", enum: ServingStatus, default: ServingStatus.ACTIVE })
    @Index()
    status: ServingStatus

    @CreateDateColumn()
    createdAt: Date

    @UpdateDateColumn()
    updatedAt: Date
}
