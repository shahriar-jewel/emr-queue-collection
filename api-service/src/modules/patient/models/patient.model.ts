import { DailyTokenModel } from "../../token/models/token.model";
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from "typeorm";

@Entity("patients")
export class PatientModel {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar", length: 15 })
  phbl: string;

  @Column({ type: "varchar", length: 100 })
  name: string;

  @Column({ type: "varchar", length: 15, nullable: true })
  phone: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  email: string;

  @Column({ type: "varchar", length: 15, nullable: true })
  empId: string;

  @Column({ type: "date", nullable: true })
  dob: Date;

  @OneToMany(() => DailyTokenModel, (token) => token.patient)
  tokens: DailyTokenModel[]

  @Column({ type: "varchar", length: 255, nullable: true })
  address: string;

  @CreateDateColumn({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
  createdAt: Date;

  @Column({ type: "timestamp", nullable: true })
  updatedAt: Date;
}
