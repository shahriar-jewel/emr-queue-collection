import { AppDataSource } from "../../../init";
import { Config } from "../../../core/Config";
import fs from "fs";
import crypto from "crypto";
import { v4 as uuidv4 } from "uuid";
import { IUserRepository } from "../interfaces/user.interface";
import { UserModel } from "../models/user.model";
import { IGuardianRepository } from "../../guardian/interfaces/guardian.interface";
import { GuardianService } from "../../guardian/services/guardian.service";
import { TutorService } from "../../tutor/services/tutor.service";
import { TutorRepository } from "../../tutor/repositories/tutor.repository";
import { ITutorRepository } from "../../tutor/interfaces/tutor.interface";
const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class SignInService {
    private userRepository: IUserRepository;

    constructor(userRepository: IUserRepository) {
        this.userRepository = userRepository;
    }

    public async register(userData: Partial<UserModel>): Promise<any> {
        const queryRunner = AppDataSource.createQueryRunner()
        await queryRunner.connect()
        await queryRunner.startTransaction()

        try {
            
            return 'oo';
        } catch (error) {
            await queryRunner.rollbackTransaction();
            console.error("Error in create:", error)
            throw new Error(error.message);
        } finally {
            await queryRunner.release();
        }
    }

    public async findUserByUsernameAndRole(username: string, role: string): Promise<Partial<UserModel>> {
        
        try {
            const user = await this.userRepository.findByUsernameAndRole(username, role);
            return user;
        } catch (error) {
            throw new Error(error.message);
        }
    }

    public digestPassword(pass: string): string {
        return crypto.createHmac("sha256", APP_CONFIG.authSecret)
            .update(`${pass} - ${APP_CONFIG.authSalt}`)
            .digest("hex");
    }
}
