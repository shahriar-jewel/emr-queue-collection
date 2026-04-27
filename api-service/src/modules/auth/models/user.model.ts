import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from "typeorm"

export enum UserRole {
  FDE = "fde",
  DOCTOR = "doctor",
  NURSE = "nurse",
  ADMIN = "admin",
  PHLEBOTOMIST = "phlebotomist",
  RADIOGRAPHER = "radiographer"
}

@Entity("users")
export class UserModel {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column({ unique: true })
  @Index()
  username: string

  @Column()
  password: string

  @Column()
  name: string

  @Column({ nullable: true })
  email?: string

  @Column({ type: "enum", enum: UserRole })
  @Index()
  role: UserRole

  @Column({ nullable: true })
  specialization?: string

  @Column({ nullable: true })
  maxPatients?: number

  @Column({ default: true })
  isActive: boolean

  @Column({ type: "timestamp", nullable: true })
  lastLogin?: Date

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date
}
