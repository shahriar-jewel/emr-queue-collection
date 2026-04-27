import { IGuardianRepository } from "../interfaces/guardian.interface";
import { EntityManager } from "typeorm";
import { GuardianModel } from "../models/guardian.model";
import { TuitionPostModel } from "../models/tuition-post.model";
import { TuitionPostSubjectModel } from "../models/tuition-posts-subjects";
import { v4 as uuidv4 } from "uuid";

export class GuardianRepository implements IGuardianRepository {

    public async create(
        guardianData: Partial<GuardianModel>,
        entityManager: EntityManager,
    ): Promise<GuardianModel> {
        try {
            const newGuardian = entityManager.create(GuardianModel, guardianData);
            return await entityManager.save(newGuardian);
        } catch (error) {
            console.error("Error in create:", error);
            throw new Error("Error creating guardian");
        }
    }

    public async getLatestGuardianWithLock(entityManager: EntityManager): Promise<GuardianModel | null> {
        return await entityManager.findOne(GuardianModel, {
            order: { guardianId: "DESC" },
            lock: { mode: "pessimistic_write" },
            where: {},
        })
    }

    public async getLatestTuitionPostWithLock(entityManager: EntityManager): Promise<TuitionPostModel | null> {
        return await entityManager.findOne(TuitionPostModel, {
            order: { jobId: "DESC" },
            lock: { mode: "pessimistic_write" },
            where: {},
        });
    }

    public async createTuitionPostWithSubjects(
        postData: Partial<TuitionPostModel> & { subjectIds: string[] },
        entityManager: EntityManager
    ): Promise<TuitionPostModel> {
        try {
            return await entityManager.transaction(async (manager) => {
                const latest = await this.getLatestTuitionPostWithLock(manager);

                let newJobIdNum = 1000;
                if (latest?.jobId?.startsWith("J-")) {
                    const num = parseInt(latest.jobId.slice(2), 10);
                    if (!isNaN(num)) newJobIdNum = num + 1;
                }

                const jobId = `J-${newJobIdNum}`;

                const postEntity = manager.create(TuitionPostModel, {
                    ...postData,
                    jobId,
                });

                const savedPost = await manager.save(postEntity);

                const subjectEntities = postData.subjectIds.map((subjectId) =>
                    manager.create(TuitionPostSubjectModel, {
                        tuitionPostSubjectId: uuidv4(),
                        jobId: savedPost.jobId,
                        subjectId,
                    })
                );

                await manager.save(subjectEntities);

                return savedPost;
            });
        } catch (error) {
            console.error("Error in createTuitionPostWithSubjects:", error);
            throw new Error("Failed to create tuition post and subjects.");
        }
    }

    public async findByUserId(userId: string, entityManager: EntityManager): Promise<GuardianModel | null> {
        try {
            return await entityManager.findOne(GuardianModel, { where: { userId } });
        } catch (error) {
            console.error("Error in findByUserId:", error);
            throw new Error("Error fetching guardian by userId");
        }
    }
}
