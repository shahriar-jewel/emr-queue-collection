import { PatientModel } from "../../patient/models/patient.model"
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  ManyToMany,
  JoinColumn,
  JoinTable,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from "typeorm"
import { DoctorModel } from "./doctor.model"
import { InvestigationModel } from "./investigation.mode"

@Entity("prescriptions")
export class PrescriptionModel {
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

  @Column({ type: "text", nullable: true })
  chiefComplaints?: string

  @Column({ type: "text", nullable: true })
  pastHistory?: string

  @Column({ type: "text", nullable: true })
  examination?: string

  @Column({ type: "text", nullable: true })
  diagnosis?: string

  @ManyToMany(() => InvestigationModel)
  @JoinTable({
    name: "prescription_investigations",
    joinColumn: { name: "prescriptionId", referencedColumnName: "id" },
    inverseJoinColumn: { name: "investigationId", referencedColumnName: "id" },
  })
  investigations: InvestigationModel[]

  @Column({ type: "text", nullable: true })
  medications?: string

  @Column({ type: "text", nullable: true })
  instructions?: string

  @Column({ nullable: true })
  referredTo?: string

  @Column({ nullable: true })
  nextVisit?: string

  @Column({ type: "boolean", default: false })
  isInvoiced: boolean

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date
}
