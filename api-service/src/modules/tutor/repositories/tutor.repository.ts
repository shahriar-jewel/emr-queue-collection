import { EntityManager } from "typeorm";
import { ITutorRepository } from "../interfaces/tutor.interface";
import { TutorModel } from "../models/tutor.model";

export class TutorRepository implements ITutorRepository {

    public async create(
        tutorData: Partial<TutorModel>,
        entityManager: EntityManager,
    ): Promise<TutorModel> {
        try {
            const newTutor = entityManager.create(TutorModel, tutorData);
            return await entityManager.save(newTutor);
        } catch (error) {
            console.error("Error in create:", error);
            throw new Error("Error creating tutor");
        }
    }

    public async getLatestTutorWithLock(entityManager: EntityManager): Promise<TutorModel | null> {
        return await entityManager.findOne(TutorModel, {
            order: { tutorId: "DESC" },
            lock: { mode: "pessimistic_write" },
            where: {},
        })
    }
}
