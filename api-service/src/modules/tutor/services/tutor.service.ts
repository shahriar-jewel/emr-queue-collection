import { AppDataSource } from "../../../init";
import { EntityManager } from "typeorm";
import { Config } from "../../../core/Config";
import fs from "fs";
import crypto from "crypto";
import { ITutorRepository } from "../interfaces/tutor.interface";
import { TutorModel } from "../models/tutor.model";
const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class TutorService {
    private tutorRepository: ITutorRepository;

    constructor(tutorRepository: ITutorRepository) {
        this.tutorRepository = tutorRepository;
    }

    public async registerTutor(tutorData: Partial<TutorModel>, entityManager: EntityManager): Promise<TutorModel> {
        try {
            const tutorId = await this.generateUniqueTutorId(entityManager);
            const newTutorData = { ...tutorData, tutorId };
            return await this.tutorRepository.create(newTutorData, entityManager);
        } catch (error) {
            console.error("Error in create:", error)
            throw new Error(error.message);
        }
    }

    private async generateUniqueTutorId(entityManager: EntityManager): Promise<string> {
        const latestTutor = await this.tutorRepository.getLatestTutorWithLock(entityManager)

        let newTutorIdNumber: number;
        if (!latestTutor) {
            newTutorIdNumber = 4000;
        } else {
            newTutorIdNumber = Number.parseInt(latestTutor.tutorId.slice(2), 10) + 1;
        }

        return `T-${newTutorIdNumber.toString()}`;
    }
}
