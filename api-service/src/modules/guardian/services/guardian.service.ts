import { IGuardianRepository } from "../interfaces/guardian.interface";
import { AppDataSource } from "../../../init";
import { EntityManager } from "typeorm";
import { Config } from "../../../core/Config";
import fs from "fs";
import crypto from "crypto";
import { GuardianModel } from "../models/guardian.model";
import { TuitionPostModel } from "../models/tuition-post.model";
const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class GuardianService {
    private guardianRepository: IGuardianRepository;

    constructor(guardianRepository: IGuardianRepository) {
        this.guardianRepository = guardianRepository;
    }

    public async registerGuardian(guardianData: Partial<GuardianModel>, entityManager: EntityManager): Promise<GuardianModel> {
        try {
            const guardianId = await this.generateUniqueGuardianId(entityManager);
            const newGuardianData = { ...guardianData, guardianId };
            return await this.guardianRepository.create(newGuardianData, entityManager);
        } catch (error) {
            console.error("Error in create:", error)
            throw new Error(error.message);
        }
    }

    private async generateUniqueGuardianId(entityManager: EntityManager): Promise<string> {
        const latestGuardian = await this.guardianRepository.getLatestGuardianWithLock(entityManager)

        let newGuardianIdNumber: number;
        if (!latestGuardian) {
            newGuardianIdNumber = 4000;
        } else {
            newGuardianIdNumber = Number.parseInt(latestGuardian.guardianId.slice(2), 10) + 1;
        }

        return `G-${newGuardianIdNumber.toString()}`;
    }

    public async createTuitionPostWithSubjects(
        postData: Partial<TuitionPostModel> & { subjectIds: string[] },
        entityManager: EntityManager
    ): Promise<TuitionPostModel> {
        try {
            return await this.guardianRepository.createTuitionPostWithSubjects(postData, entityManager);
        } catch (error) {
            console.error("Error in tuition post create:", error);
            throw new Error(error.message);
        }
    }

    public async findGuardianByUserId(userId: string, entityManager: EntityManager): Promise<GuardianModel | null> {
        return await this.guardianRepository.findByUserId(userId, entityManager);
    }

}
