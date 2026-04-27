import { UserModel } from "../../auth/models/user.model"
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from "typeorm"

@Entity("nurses")
export class NurseModel {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column()
  @Index()
  userId: string

  @ManyToOne(() => UserModel)
  @JoinColumn()
  user: UserModel

  @Column()
  name: string

  @Column()
  specialization: string

  @Column({ default: true })
  @Index()
  isAvailable: boolean

  @Column({ default: 0 })
  currentPatients: number

  @Column({ default: 5 })
  maxPatients: number

  @Column({ type: "varchar", nullable: true })
  roomNo: string | null

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date
}
