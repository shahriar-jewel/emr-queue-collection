import { ICouponRepository } from '../interfaces/coupon.interface';
import { CouponCategory } from '../models/coupon-details.model';
import { CouponModel } from '../models/coupon.model';


export class CouponService {
    private couponRepository: ICouponRepository;

    constructor(couponRepository: ICouponRepository) {
        this.couponRepository = couponRepository;
    }

    public async create(couponData: any): Promise<any> {
        return await this.couponRepository.create(couponData);
    }

    public async edit(couponId: string): Promise<any> {
        return await this.couponRepository.findByCouponId(couponId);
    }

    public async update(couponId: string, couponData: any): Promise<any> {
        return await this.couponRepository.update(couponId, couponData);
    }

    public async getCoupons(): Promise<CouponModel[]> {
        return await this.couponRepository.getCoupons();
    }

    public async getAll(status: string, page: number, pageSize: number, search?: string): Promise<any> {
        try {
            return await this.couponRepository.getAll(status, page, pageSize, search);
        } catch (error) {
            console.error("❌ Error in CouponService.getAll:", error);
            throw new Error("Failed to retrieve coupons");
        }
    }

    public async assignCoupon(assignments: { couponId: string | null, products: { id: string, category: string }[] }[]): Promise<void> {

        const formattedAssignments = assignments.map(item => ({
            couponId: item.couponId,
            products: item.products.map(product => ({
                productId: product.id,
                category: product.category as CouponCategory,
            })),
        }));

        await this.couponRepository.assignCoupon(formattedAssignments);
    }
}
