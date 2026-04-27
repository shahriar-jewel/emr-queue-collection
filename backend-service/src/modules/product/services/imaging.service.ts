import jwt from 'jsonwebtoken';
import { Config } from "../../../core/Config";
import fs from "fs";
const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));
import { OracleDbService } from '../../../utils/oracle-connection';
import { Tag } from '../../../utils/tag';
import { v4 as uuidv4 } from "uuid";
import { IImagingRepository } from '../interfaces/imaging.interface';
import { ProductModel } from '../models/product.model';

export class ImagingService {
    private imagingRepository: IImagingRepository;

    constructor(imagingRepository: IImagingRepository) {
        this.imagingRepository = imagingRepository;
    }

    public async sync(): Promise<any> {
        try {
            const connection = await OracleDbService.getConnection();
            const externalData = await this.imagingRepository.sync(connection);
            await connection.close();

            for (const item of externalData) {
                const existingRecord = await this.imagingRepository.findOne(Tag.IMAGING_SERVICES, item[1]);

                if (existingRecord) {
                    // Update existing record
                    await this.imagingRepository.update(existingRecord.productId, {
                        name: item[1],
                        price: item[2]
                    });
                } else {
                    // Insert new record
                    await this.imagingRepository.save({
                        productId: uuidv4(),
                        name: item[1],
                        price: item[2],
                        category: Tag.IMAGING_SERVICES
                    });
                }
            }
        } catch (error) {
            console.log(error.message);
        }
    }

    public async getByProductId(productId: string): Promise<ProductModel> {
        try {
            return await this.imagingRepository.getByProductId(productId);
        } catch (error) {
            console.error("❌ Error in ImagingService.getByProductId:", error);
            throw new Error("Failed to retrieve imaging services");
        }
    }

    public async update(
        productId: string,
        updateData: Partial<ProductModel>
    ): Promise<any> {
        try {
            const updatedService = await this.imagingRepository.update(productId, updateData);
            if (!updatedService) {
                throw new Error("Imaging service not found or could not be updated");
            }
            return updatedService;
        } catch (error) {
            console.error("Error updating imaging service:", error);
            throw new Error("Error updating imaging service");
        }
    }
}
