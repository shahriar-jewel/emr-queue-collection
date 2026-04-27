import { EntityManager } from 'typeorm';
import { GuardianModel } from '../models/guardian.model';
import { TuitionPostModel } from '../models/tuition-post.model';

export interface IGuardianRepository {
  create(data: Partial<GuardianModel>, entityManager?: EntityManager): Promise<GuardianModel>;
  getLatestGuardianWithLock(entityManager: EntityManager): Promise<GuardianModel | null>;
  createTuitionPostWithSubjects(
    postData: Partial<TuitionPostModel> & { subjectIds: string[] },
    entityManager: EntityManager
  ): Promise<TuitionPostModel>;

  getLatestTuitionPostWithLock(
    entityManager: EntityManager
  ): Promise<TuitionPostModel | null>;
  findByUserId(userId: string, entityManager: EntityManager) : Promise<GuardianModel | null>;
}
