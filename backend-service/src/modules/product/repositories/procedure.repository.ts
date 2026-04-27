import { QueryRunner, UpdateResult } from "typeorm";
import { ICareRepository } from "../interfaces/care.interface";
import { ProductModel } from "../models/product.model";
import { AppDataSource } from "../../../init";
import oracledb from "oracledb";
import { IImagingRepository } from "../interfaces/imaging.interface";
import { IProcedureRepository } from "../interfaces/procedures.interface";

export class ProcedureRepository implements IProcedureRepository {
    private productModel = AppDataSource.getRepository(ProductModel);

    public async sync(connection: oracledb.Connection): Promise<any> {
        try {
            const query = `SELECT s.SERVICE_NAME, t.TOTALCHARGES
            FROM PRHLIVE.SERVICEMASTER s
            LEFT JOIN TARIFF t ON s.SERVICE_MASTER_ID = t.SERVICE_ID
            LEFT JOIN PRHLIVE.LOOKUPENTITY l ON s.SERVICE_TYPE = l.LOOKUPID
            WHERE t.TARFFIC_CLASS_ID = 405883
            AND s.SERVICE_TYPE = 1012
            AND s.IS_ACTIVE = 'Y'
            AND t.EFFECTIVEDATE = ( SELECT MAX(t2.EFFECTIVEDATE) FROM PRHLIVE.TARIFF t2 WHERE t2.SERVICE_ID = s.SERVICE_MASTER_ID )`;

            const result = await connection.execute(query);
            return result.rows || null;

        } catch (error) {
            console.error("Error fetching lab services:", error);
            throw new Error("Failed to fetch lab services");
        }
    }

    public async findOne(category: string, name: string): Promise<ProductModel | null> {
        try {
            return await this.productModel.findOne({
                where: { name, category },
            });
        } catch (error) {
            console.error(`❌ Error finding product: ${name}`, error);
            throw new Error(`Failed to find product: ${name}`);
        }
    }

    public async save(data: Partial<ProductModel>): Promise<ProductModel> {
        try {
            const savedProduct = await this.productModel.save(data);
            return savedProduct;
        } catch (error) {
            console.error("❌ Error saving product:", error);
            throw new Error("Failed to save product");
        }
    }

    public async getByProductId(productId: string): Promise<ProductModel | null> {
        try {
            return await this.productModel.findOne({
                where: { productId },
                select: ["name", "price", "discount", "position", "status", "isFeatured"],
            });
        } catch (error) {
            console.error(`❌ Error finding product: ${productId}`, error);
            throw new Error(`Failed to find product: ${productId}`);
        }
    }

    public async update(productId: string, data: Partial<ProductModel>): Promise<boolean> {
        try {
            const result: UpdateResult = await this.productModel.update({ productId }, data);

            return result.affected !== undefined && result.affected > 0;
        } catch (error) {
            console.error(`❌ Error updating product ID ${productId}:`, error);
            throw new Error(`Failed to update product ID ${productId}`);
        }
    }
}
