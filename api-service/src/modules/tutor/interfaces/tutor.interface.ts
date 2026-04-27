import { EntityManager } from 'typeorm';
import { TutorModel } from '../models/tutor.model';

export interface ITutorRepository {
  create(data: Partial<TutorModel>, entityManager?: EntityManager): Promise<TutorModel>;
  getLatestTutorWithLock(entityManager: EntityManager): Promise<TutorModel | null>;
}
