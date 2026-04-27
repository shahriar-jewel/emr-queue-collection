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
import { NurseModel } from "./nurse.model"
import { DailyTokenModel } from "../../token/models/token.model"

// export enum NursePatientStatus {
//   WAITING = "waiting",
//   IN_CARE = "in_care",
//   READY_FOR_DOCTOR = "ready_for_doctor",
//   COMPLETED = "completed",
// }

export enum PatientPriority {
  NORMAL = "normal",
  URGENT = "urgent",
  EMERGENCY = "emergency",
}

@Entity("nurse_patients")
export class NursePatientModel {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column()
  @Index()
  patientId: string

  @Column()
  @Index()
  tokenId: string

  @OneToOne(() => DailyTokenModel)
  @JoinColumn()
  token: DailyTokenModel

  @ManyToOne(() => PatientModel)
  @JoinColumn()
  patient: PatientModel

  @Column()
  @Index()
  nurseId: string

  @ManyToOne(() => NurseModel)
  @JoinColumn()
  nurse: NurseModel

  @Column({ type: "timestamp" })
  assignedTime: Date

  @Column({ type: "timestamp", nullable: true })
  careStartTime?: Date

  @Column({ type: "timestamp", nullable: true })
  careEndTime?: Date

//   @Column({ type: "enum", enum: NursePatientStatus, default: NursePatientStatus.WAITING })
//   @Index()
//   status: NursePatientStatus

  @Column({ type: "enum", enum: PatientPriority, default: PatientPriority.NORMAL })
  @Index()
  priority: PatientPriority

  @Column({ type: "text", nullable: true })
  nurseNotes?: string

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date
}
