import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from "typeorm"

export enum InvestigationType {
  LAB = "lab",
  IMAGING = "imaging",
}

@Entity("investigations")
export class InvestigationModel {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column({ unique: true })
  name: string

  @Column({ type: "text", nullable: true })
  description?: string

  @Column({
    type: "enum",
    enum: InvestigationType,
    default: InvestigationType.LAB,
  })
  type: InvestigationType

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  price: number

  @Column({ default: true })
  isActive: boolean

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date
}
