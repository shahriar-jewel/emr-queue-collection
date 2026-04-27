import { PrescriptionModel } from "../../doctor/models/prescription.model"
import { PatientModel } from "../../patient/models/patient.model"
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm"

@Entity("invoices")
export class InvoiceModel {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column()
  prescriptionId: string

  @ManyToOne(() => PrescriptionModel)
  @JoinColumn({ name: "prescriptionId" })
  prescription: PrescriptionModel

  @Column()
  patientId: string

  @ManyToOne(() => PatientModel)
  @JoinColumn({ name: "patientId" })
  patient: PatientModel

  @Column("jsonb")
  items: Array<{
    investigationId: string
    name: string
    type: string
    price: number
  }>

  @Column("simple-array", { nullable: true, default: "" })
  collectedInvestigations: string[]

  @Column("decimal", { precision: 10, scale: 2 })
  totalAmount: number

  @Column({ default: "pending" })
  status: string

  @CreateDateColumn()
  createdAt: Date
}
