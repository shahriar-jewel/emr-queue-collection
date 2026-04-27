import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Unique } from "typeorm";

@Entity("products")
@Unique(["productId"])
export class ProductModel {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: "varchar", length: 50 })
    productId: string;

    @Column({ type: "varchar", length: 255 })
    name: string;

    @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
    price: number;

    @Column({ type: "varchar", length: 255, nullable: true })
    thumbnailImage: string | null; // Stores the URL or file path of the thumbnail

    @Column({ type: "varchar", length: 255, nullable: true })
    image: string; // Stores the URL or file path of the main image

    @Column({ type: "text", nullable: true })
    description: string | null;

    @Column({ type: "boolean", default: false })
    status: boolean;

    @Column({ type: "varchar", length: 50 })
    category: string;

    @Column({ type: "boolean", default: false })
    isFeatured: boolean;

    @Column({ type: "int", default: 0 })
    position: number; // Defines the order in which the product is displayed

    @Column({ type: "decimal", precision: 5, scale: 2, default: 0 })
    discount: number; // Discount percentage or amount

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @Column({ type: "varchar", nullable: true })
    inactiveBy: string | null;

    @Column({ type: "varchar", nullable: true })
    createdBy: string | null;

    @Column({ type: "varchar", nullable: true })
    updatedBy: string | null;
}
