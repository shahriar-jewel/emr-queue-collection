import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Unique } from "typeorm";

@Entity("lab-results")
@Unique(["labResultId"])
export class LabResultModel {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: "varchar", length: 15 })
    labResultId: string;

    @Column({ type: "varchar", length: 15 })
    mrno: string;

    @Column({ type: "varchar", length: 70 })
    patientName: string;

    @Column({ type: "varchar", length: 50 })
    labServiceName: string;

    @Column({ type: "varchar", length: 20, default: "pending" })
    status: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
