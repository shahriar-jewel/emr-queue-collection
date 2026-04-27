import {
    Entity,
    Column,
    PrimaryGeneratedColumn,
    CreateDateColumn,
    UpdateDateColumn,
    Unique,
    Index,
  } from "typeorm";

  export enum CouponCategory {
    LAB_SERVICES = "lab_services",
    IMAGING_SERVICES = "imaging_services",
    PROCEDURES = "procedures",
    PACKAGES = "packages",
  }

  @Entity("coupon_details")
  @Unique(["couponDetailsId"])
  export class CouponDetailModel {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: "varchar", length: 50 })
    @Index()
    couponDetailsId: string;

    @Column({ type: "varchar", length: 50 })
    @Index()
    couponId: string;

    @Column({
      type: "enum",
      enum: CouponCategory,
      default: CouponCategory.LAB_SERVICES,
    })
    category: CouponCategory;

    @Column({ type: "varchar", length: 50 })
    productId: string;

    @CreateDateColumn({ type: "timestamp" })
    createdAt: Date;

    @UpdateDateColumn({ type: "timestamp" })
    updatedAt: Date;
  }
