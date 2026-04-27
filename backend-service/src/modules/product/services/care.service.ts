import jwt from 'jsonwebtoken';
import { Config } from "../../../core/Config";
import fs from "fs";
const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));
import axios from 'axios';
import crypto from 'crypto';
import { ICareRepository } from '../interfaces/care.interface';
import { OracleDbService } from '../../../utils/oracle-connection';
import { Tag } from '../../../utils/tag';
import { v4 as uuidv4 } from "uuid";
import { ProductModel } from '../models/product.model';

export class CareService {
    private careRepository: ICareRepository;

    constructor(careRepository: ICareRepository) {
        this.careRepository = careRepository;
    }

    public async sync(): Promise<any> {
        try {
            const connection = await OracleDbService.getConnection();
            const externalData = await this.careRepository.sync(connection);
            await connection.close();

            for (const item of externalData) {
                const existingRecord = await this.careRepository.findOne(Tag.LAB_SERVICES, item[0]);

                if (existingRecord) {
                    // Update existing record
                    await this.careRepository.update(existingRecord.productId, {
                        name: item[0],
                        price: item[1]
                    });
                } else {
                    // Insert new record
                    await this.careRepository.save({
                        productId: uuidv4(),
                        name: item[0],
                        price: item[1],
                        category: Tag.LAB_SERVICES
                    });
                }
            }
        } catch (error) {
            console.log(error.message);
        }
    }

    public async getByProductId(productId: string): Promise<ProductModel> {
        try {
            return await this.careRepository.getByProductId(productId);
        } catch (error) {
            console.error("❌ Error in CareService.getByProductId:", error);
            throw new Error("Failed to retrieve services");
        }
    }

    public async update(
        productId: string,
        updateData: Partial<ProductModel>
    ): Promise<any> {
        try {
            const updatedService = await this.careRepository.update(productId, updateData);
            if (!updatedService) {
                throw new Error("Service not found or could not be updated");
            }
            return updatedService;
        } catch (error) {
            console.error("Error updating service:", error);
            throw new Error("Error updating service");
        }
    }
}
