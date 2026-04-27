import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm"
import { DoctorModel } from "./doctor.model"

@Entity("doctor_break")
export class DoctorBreakModel {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column()
  doctorId: string

  @ManyToOne(() => DoctorModel)
  @JoinColumn()
  doctor: DoctorModel

  @Column({ type: "timestamp" })
  breakStartTime: Date

  @Column({ type: "timestamp", nullable: true })
  breakEndTime: Date

  @Column({ type: "text", nullable: true })
  breakReason: string

  @Column({ type: "int", nullable: true })
  breakDurationMinutes: number

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date
}
