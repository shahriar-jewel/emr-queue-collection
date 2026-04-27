import { QueryRunner } from "typeorm";
import { ProductModel } from "../models/product.model";
import oracledb from "oracledb";

export interface IProcedureRepository {
    sync(connection: oracledb.Connection): Promise<any>;
    findOne(category: string, name: string): Promise<ProductModel | null>;
    update(productId: string, data: Partial<ProductModel>): Promise<boolean>;
    save(data: Partial<ProductModel>): Promise<ProductModel>;
    getByProductId(productId: string): Promise<ProductModel | null>;
}
