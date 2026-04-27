import { QueryRunner, UpdateResult } from "typeorm";
import { ICareRepository } from "../interfaces/care.interface";
import { ProductModel } from "../models/product.model";
import { AppDataSource } from "../../../init";
import oracledb from "oracledb";
import { IPackageRepository } from "../interfaces/package.interface";
import { Tag } from "../../../utils/tag";

export class PackageRepository implements IPackageRepository {
    private productModel = AppDataSource.getRepository(ProductModel);

    public async sync(connection: oracledb.Connection): Promise<any> {
        try {
            const query = `SELECT
                    p.PACKAGENAME,
                    pc.COMPONENTNAME,
                    t.TOTALCHARGES
                    FROM PRHLIVE.PACKAGEDEFINITION p
                    LEFT JOIN PRHLIVE.PACKAGECOMPONENT pc ON p.PACKAGEID = pc.PACKAGEID
                    LEFT JOIN TARIFF t ON p.SERVICEMASTERID = t.SERVICE_ID
                    WHERE t.TARFFIC_CLASS_ID = 405883
                    AND p.ACTIVE = 1
                    AND pc.ACTIVE = 1
                    AND t.EFFECTIVEDATE = (
                        SELECT MAX(t2.EFFECTIVEDATE)
                        FROM PRHLIVE.TARIFF t2
                        WHERE t2.SERVICE_ID = p.SERVICEMASTERID
                    )`;

            const result = await connection.execute(query);
            return result.rows || null;

        } catch (error) {
            console.error("Error fetching packages:", error);
            throw new Error("Failed to fetch packages");
        }
    }

    public async getAll(
        isFeatured: string = 'All',
        status: string = 'All',
        page: number = 1,
        pageSize: number = 10,
        category: string = Tag.PACKAGES,
        search?: string
    ): Promise<{ data: ProductModel[]; currentPage: number; totalPages: number; totalItems: number }> {
        try {
            const queryBuilder = this.productModel
                .createQueryBuilder("products")
                .select(["products.productId", "products.name", "products.price", "products.discount", "products.status", "products.isFeatured", "products.category"])
                .where("products.category = :category", { category })
                .orderBy("products.position", "ASC");

            if (isFeatured !== 'All') {
                if (isFeatured === 'true') {
                    queryBuilder.andWhere("products.isFeatured = :isFeatured", { isFeatured: true });
                } else {
                    queryBuilder.andWhere("products.isFeatured = :isFeatured", { isFeatured: false });
                }
            }

            if (status !== 'All') {
                if (status === 'true') {
                    queryBuilder.andWhere("products.status = :status", { status: true });
                } else {
                    queryBuilder.andWhere("products.status = :status", { status: false });
                }
            }

            if (search) {
                queryBuilder.andWhere("LOWER(products.name) LIKE LOWER(:search)", { search: `%${search}%` });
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
            console.error("❌ Error fetching packages:", error);
            throw error;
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

    public async getByProductId(productId: string): Promise<ProductModel | null> {
        try {
            return await this.productModel.findOne({
                where: { productId },
                select: ["name", "price", "discount", "position", "thumbnailImage", "description", "status", "isFeatured"],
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

    public async save(data: Partial<ProductModel>): Promise<ProductModel> {
        try {
            const savedProduct = await this.productModel.save(data);
            return savedProduct;
        } catch (error) {
            console.error("❌ Error saving product:", error);
            throw new Error("Failed to save product");
        }
    }
}
