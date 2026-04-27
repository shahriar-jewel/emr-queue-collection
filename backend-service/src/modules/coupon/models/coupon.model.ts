import {
    Entity,
    Column,
    PrimaryGeneratedColumn,
    CreateDateColumn,
    UpdateDateColumn,
    Unique,
    Index,
  } from "typeorm";

  @Entity("coupons")
  @Unique(["couponId"])
  export class CouponModel {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: "varchar", length: 50 })
    couponId: string;

    @Column({ type: "varchar", length: 50 })
    code: string;

    @Column({ type: "decimal", precision: 5, scale: 2 })
    discountPercentage: number;

    @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
    cappedDiscount: number;

    @Column({ type: "timestamp", nullable: true })
    expireDate: Date | null;

    @Column({ type: "boolean", default: true })
    status: boolean;

    @CreateDateColumn({ type: "timestamp" })
    createdAt: Date;

    @UpdateDateColumn({ type: "timestamp" })
    updatedAt: Date;

    @Column({ type: "varchar", length: 50, nullable: true })
    createdBy: string | null;

    @Column({ type: "varchar", length: 50, nullable: true })
    updatedBy: string | null;
  }
