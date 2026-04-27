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

export class SignUpService {
    private userRepository: IUserRepository;
    private guardianService: GuardianService;
    private tutorService: TutorService;

    constructor(userRepository: IUserRepository) {
        this.userRepository = userRepository;
    }

    public async register(userData: Partial<UserModel>): Promise<Partial<UserModel>> {
        const queryRunner = AppDataSource.createQueryRunner()
        await queryRunner.connect()
        await queryRunner.startTransaction()

        try {
            // Check phone


            const hashedPassword = this.digestPassword(userData.password);
            const userId = uuidv4();

            const newUserData = { ...userData, password: hashedPassword, userId };
            const savedUser = await this.userRepository.create(newUserData, queryRunner.manager);


            await queryRunner.commitTransaction();
            // const relations = [];
            // if (userData.userType === UserType.GUARDIAN) {
            //     relations.push("guardian");
            // } else if (userData.userType === UserType.TUTOR) {
            //     relations.push("tutor");
            // }

            // const completeUser = await this.userRepository.findOneWithRelations(savedUser.userId, relations);
            return savedUser;
        } catch (error) {
            await queryRunner.rollbackTransaction();
            console.error("Error in create:", error)
            throw new Error(error);
        } finally {
            await queryRunner.release();
        }
    }

    public async requestLogout(userId: string, userRole: string): Promise<boolean> {
        try {
            return await this.userRepository.requestLogout(userId, userRole);
        } catch (error) {
            throw new Error(error.message);
        }
    }

    private digestPassword(pass: string): string {
        return crypto.createHmac("sha256", APP_CONFIG.authSecret)
            .update(`${pass} - ${APP_CONFIG.authSalt}`)
            .digest("hex");
    }
}
