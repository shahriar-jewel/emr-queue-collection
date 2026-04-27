import { QueryRunner, UpdateResult } from "typeorm";
import { ICareRepository } from "../interfaces/care.interface";
import { ProductModel } from "../models/product.model";
import { AppDataSource } from "../../../init";
import oracledb from "oracledb";

export class CareRepository implements ICareRepository {
    private productModel = AppDataSource.getRepository(ProductModel);

    public async sync(connection: oracledb.Connection): Promise<any> {
        try {
            const query = `select
                            sm.service_name,
                                t.totalcharges
                            from
                            tariff t
                            left join servicemaster sm
                                on t.service_id = sm.service_master_id
                            where
                            t.active = 1
                            and t.tarffic_class_id = 405883
                            and t.id in (select max(id) from tariff group by originalid)
                            and upper(t.name) not like '%(B2B)%'
                            AND sm.PAYOUTGROUP = 6724000
                            AND sm.IS_ACTIVE = 'Y'
                            order by
                            sm.service_name`;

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
