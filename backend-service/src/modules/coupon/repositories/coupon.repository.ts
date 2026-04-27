import { AppDataSource } from "../../../init";
import { ICouponRepository } from "../interfaces/coupon.interface";
import { CouponCategory, CouponDetailModel } from "../models/coupon-details.model";
import { CouponModel } from "../models/coupon.model";
import { v4 as uuidv4 } from "uuid";

export class CouponRepository implements ICouponRepository {
    private couponModel = AppDataSource.getRepository(CouponModel);
    private couponDetailModel = AppDataSource.getRepository(CouponDetailModel);

    public async create(couponData: any): Promise<CouponModel> {
        const coupon = this.couponModel.create(couponData);
        return await this.couponModel.save({ ...couponData });
    }

    public async findByCouponId(couponId: string): Promise<CouponModel | null> {
        return await this.couponModel.findOne({ where: { couponId } });
    }

    public async update(couponId: string, couponData: any): Promise<CouponModel | null> {
        const coupon = await this.couponModel.findOne({ where: { couponId } });
        if (!coupon) return null;

        Object.assign(coupon, couponData);
        return await this.couponModel.save(coupon);
    }

    public async delete(couponId: string): Promise<void> {
        const coupon = await this.couponModel.findOne({ where: { couponId } });
        if (coupon) {
            await this.couponModel.remove(coupon);
        }
    }

    public async getAll(
        status: string = 'All',
        page: number = 1,
        pageSize: number = 10,
        search?: string
    ): Promise<{ data: CouponModel[]; currentPage: number; totalPages: number; totalItems: number }> {
        try {
            const queryBuilder = this.couponModel
                .createQueryBuilder("coupons")
                .select(["coupons.couponId", "coupons.code", "coupons.discountPercentage", "coupons.cappedDiscount", "coupons.expireDate", "coupons.status"])
                .orderBy("coupons.createdAt", "ASC");

            // if (status !== 'All') {
            //     if (status === 'true') {
            //         queryBuilder.andWhere("products.status = :status", { status: true });
            //     } else {
            //         queryBuilder.andWhere("products.status = :status", { status: false });
            //     }
            // }

            if (search) {
                queryBuilder.andWhere("LOWER(coupons.code) LIKE LOWER(:search)", { search: `%${search}%` });
            }

            const [data, total] = await queryBuilder
                .skip((page - 1) * pageSize)
                .take(pageSize)
                .getManyAndCount();

            const totalPages = Math.ceil(total / pageSize);

            return {
                data,
                currentPage: page,
                totalPages,
                totalItems: total,
            };
        } catch (error) {
            console.error("❌ Error fetching coupons:", error);
            throw error;
        }
    }

    public async getCoupons(): Promise<CouponModel[]> {
        try {
            const coupons = await this.couponModel.find({
                where: { status: true },
                select: ["couponId", "code", "discountPercentage"],
                order: { createdAt: "DESC" },
            });
            return coupons;
        } catch (error) {
            console.error("❌ Error fetching active coupons:", error);
            throw new Error("Failed to fetch active coupons");
        }
    }

    public async assignCoupon(assignments: {
        couponId: string | null,
        products: { productId: string, category: string }[]
    }[]): Promise<void> {
        for (const assignment of assignments) {
            const { couponId, products } = assignment;

            for (const product of products) {
                const { productId, category } = product;

                // Check if the coupon detail already exists
                const existingDetail = await this.couponDetailModel.findOne({
                    where: { productId, category: category as CouponCategory },
                });

                if (couponId) {
                    if (existingDetail) {
                        // Update existing record
                        existingDetail.couponId = couponId;
                        existingDetail.category = category as CouponCategory;
                        await this.couponDetailModel.save(existingDetail);
                    } else {
                        // Create new record
                        const newDetail = this.couponDetailModel.create({
                            couponDetailsId : uuidv4(),
                            couponId,
                            productId,
                            category: category as CouponCategory,
                        });
                        await this.couponDetailModel.save(newDetail);
                    }
                } else {
                    // If couponId is null, delete any existing record
                    if (existingDetail) {
                        await this.couponDetailModel.remove(existingDetail);
                    }
                }
            }
        }
    }
}
