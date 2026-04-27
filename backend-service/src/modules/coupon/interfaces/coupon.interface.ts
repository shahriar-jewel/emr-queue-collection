import { CouponCategory } from "../models/coupon-details.model";
import { CouponModel } from "../models/coupon.model";

export interface ICouponRepository {
    create(couponData: any): Promise<CouponModel>;
    findByCouponId(couponId: string): Promise<CouponModel | null>;
    getCoupons(): Promise<CouponModel[] | null>;
    update(couponId: string, couponData: any): Promise<CouponModel | null>;
    delete(couponId: string): Promise<void>;
    getAll(status: string, page: number, limit: number, search?: string): Promise<any>;
    assignCoupon(assignments: { couponId: string | null; products: { productId: string; category: CouponCategory; }[] }[]): Promise<void>;
}