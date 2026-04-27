import { UserModel } from "../../auth/models/user.model"
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm"
import { ServingPatientModel } from "./serving-patient.model"
import { PrescriptionModel } from "./prescription.model"

@Entity("doctors")
export class DoctorModel {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column()
  userId: string

  @OneToOne(() => UserModel)
  @JoinColumn()
  user: UserModel

  @Column()
  name: string

  @Column({ type: "varchar", nullable: true })
  nameBangla: string | null

  @Column()
  specialization: string

  @Column({ default: true })
  isAvailable: boolean

  @Column({ default: 0 })
  currentPatients: number

  @Column({ default: 5 })
  maxPatients: number

  @Column({ default: false })
  isOnBreak: boolean

  @Column({ type: "varchar", nullable: true })
  roomNo: string | null

//   @OneToMany(
//     () => ServingPatientModel,
//     (servingPatient) => servingPatient.doctor,
//   )
//   servingPatients: ServingPatientModel[]

  @OneToMany(
    () => PrescriptionModel,
    (prescription) => prescription.doctor,
  )
  prescriptions: PrescriptionModel[]

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date
}
