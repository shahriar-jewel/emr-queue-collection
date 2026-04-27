import { Config } from "../../../core/Config";
import fs from "fs";
const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));
import { OracleDbService } from '../../../utils/oracle-connection';
import { Tag } from '../../../utils/tag';
import { v4 as uuidv4 } from "uuid";
import { IPackageRepository } from '../interfaces/package.interface';
import { ProductModel } from "../models/product.model";

export class PackageService {
    private packageRepository: IPackageRepository;

    constructor(packageRepository: IPackageRepository) {
        this.packageRepository = packageRepository;
    }

    public async sync(): Promise<any> {
        try {
            const connection = await OracleDbService.getConnection();
            const externalData = await this.packageRepository.sync(connection);
            await connection.close();

            for (const item of externalData) {
                const existingRecord = await this.packageRepository.findOne(Tag.PACKAGES, item[0]);

                if (existingRecord) {
                    // Update existing record
                    await this.packageRepository.update(existingRecord.productId, {
                        name: item[0],
                        price: item[2]
                    });
                } else {
                    // Insert new record
                    await this.packageRepository.save({
                        productId: uuidv4(),
                        name: item[0],
                        description: item[1],
                        price: item[2],
                        category: Tag.PACKAGES
                    });
                }
            }
        } catch (error) {
            console.log(error.message);
        }
    }

    public async getAll(isFeatured: string, status: string, page: number, pageSize: number, category: string, search?: string): Promise<any> {
        try {
            return await this.packageRepository.getAll(isFeatured, status, page, pageSize, category, search);
        } catch (error) {
            console.error("❌ Error in LabService.get:", error);
            throw new Error("Failed to retrieve lab services");
        }
    }

    public async getByProductId(productId: string): Promise<ProductModel> {
        try {
            return await this.packageRepository.getByProductId(productId);
        } catch (error) {
            console.error("❌ Error in PackageService.getByProductId:", error);
            throw new Error("Failed to retrieve packages");
        }
    }

    public async getCoupons(productId: string): Promise<ProductModel> {
        try {
            return await this.packageRepository.getByProductId(productId);
        } catch (error) {
            console.error("❌ Error in PackageService.getByProductId:", error);
            throw new Error("Failed to retrieve packages");
        }
    }

    public async update(
        productId: string,
        updateData: Partial<ProductModel>
    ): Promise<any> {
        try {
            const updatedPackage = await this.packageRepository.update(productId, updateData);
            if (!updatedPackage) {
                throw new Error("Package not found or could not be updated");
            }
            return updatedPackage;
        } catch (error) {
            console.error("Error updating package:", error);
            throw new Error("Error updating package");
        }
    }
}
