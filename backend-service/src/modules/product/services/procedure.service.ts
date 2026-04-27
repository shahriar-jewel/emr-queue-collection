import jwt from 'jsonwebtoken';
import { Config } from "../../../core/Config";
import fs from "fs";
const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));
import { OracleDbService } from '../../../utils/oracle-connection';
import { Tag } from '../../../utils/tag';
import { v4 as uuidv4 } from "uuid";
import { IProcedureRepository } from '../interfaces/procedures.interface';
import { ProductModel } from '../models/product.model';

export class ProcedureService {
    private procedureRepository: IProcedureRepository;

    constructor(procedureRepository: IProcedureRepository) {
        this.procedureRepository = procedureRepository;
    }

    public async sync(): Promise<any> {
        try {
            const connection = await OracleDbService.getConnection();
            const externalData = await this.procedureRepository.sync(connection);
            await connection.close();

            for (const item of externalData) {
                const existingRecord = await this.procedureRepository.findOne(Tag.PROCEDURES, item[0]);

                if (existingRecord) {
                    // Update existing record
                    await this.procedureRepository.update(existingRecord.productId, {
                        name: item[0],
                        price: item[1]
                    });
                } else {
                    // Insert new record
                    await this.procedureRepository.save({
                        productId: uuidv4(),
                        name: item[0],
                        price: item[1],
                        category: Tag.PROCEDURES
                    });
                }
            }
        } catch (error) {
            console.log(error.message);
        }
    }

        public async getByProductId(productId: string): Promise<ProductModel> {
            try {
                return await this.procedureRepository.getByProductId(productId);
            } catch (error) {
                console.error("❌ Error in ProcedureService.getByProductId:", error);
                throw new Error("Failed to retrieve procedures");
            }
        }

        public async update(
            productId: string,
            updateData: Partial<ProductModel>
        ): Promise<any> {
            try {
                const updatedProcedure = await this.procedureRepository.update(productId, updateData);
                if (!updatedProcedure) {
                    throw new Error("Procedure not found or could not be updated");
                }
                return updatedProcedure;
            } catch (error) {
                console.error("Error updating procedure:", error);
                throw new Error("Error updating procedure");
            }
        }
}
