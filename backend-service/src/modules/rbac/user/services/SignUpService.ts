import { IUserRepository } from "../interfaces/user-repository.interface";
import jwt from 'jsonwebtoken';
import { Config } from "../../../../core/Config";
import fs from "fs";
const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));
import axios from 'axios';
import { UserModel } from "../models/user.model";
import { DataSource } from "typeorm";
import { ProviderModel } from "../models/provider.model";

export class SignUpService {
    private userRepository: IUserRepository;
    private dataSource: DataSource;

    constructor(userRepository: IUserRepository, dataSource: DataSource) {
        this.userRepository = userRepository;
        this.dataSource = dataSource;
    }

    public async getByEmpId(empId: string): Promise<UserModel> {
        try {
            return await this.userRepository.getByEmpId(empId);
        } catch (error) {
            return null;
        }
    }

    public async createUser(userData: Partial<UserModel>, services: []): Promise<UserModel> {
        const queryRunner = this.dataSource.createQueryRunner();

        await queryRunner.connect();
        await queryRunner.startTransaction();
        try {
            const newUser = await this.userRepository.createUser(userData, queryRunner);
            const providerData: ProviderModel[] = [];

        if (services.length > 0) {
            for (const serviceId of services) {
                const provider = new ProviderModel();
                provider.userId = newUser.userId;
                provider.serviceId = serviceId;
                provider.createdAt = new Date();
                provider.updatedAt = new Date();

                providerData.push(provider);
            }

            // Now pass the providerData array to the createProvider method
            await this.userRepository.createProvider(providerData, queryRunner);
        }

            await queryRunner.commitTransaction(); // Commit the transaction
            console.log("Transaction successfully committed");
            return newUser;
        } catch (error) {
            await queryRunner.rollbackTransaction();
            console.error("Transaction failed, rolling back:", error);
            throw new Error("Error creating user and provider data");
        } finally {
            await queryRunner.release(); // Release the query runner
            console.log("Transaction resources released");
        }
    }
}
