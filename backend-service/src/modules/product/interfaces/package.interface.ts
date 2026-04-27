import { QueryRunner } from "typeorm";
import { ProductModel } from "../models/product.model";
import oracledb from "oracledb";
import { CouponModel } from "../../coupon/models/coupon.model";

export interface IPackageRepository {
    sync(connection: oracledb.Connection): Promise<any>;
    findOne(category: string, name: string): Promise<ProductModel | null>;
    update(productId: string, data: Partial<ProductModel>): Promise<boolean>;
    save(data: Partial<ProductModel>): Promise<ProductModel>;
    getAll(isFeatured: string, status: string, page: number, limit: number, category: string, search?: string): Promise<any>;
    getByProductId(productId: string): Promise<ProductModel | null>;
}
