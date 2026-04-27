import { EntityManager } from 'typeorm';
import { UserModel } from '../models/user.model';

export interface IUserRepository {
    create(data: Partial<UserModel>, entityManager?: EntityManager): Promise<UserModel>;
    findByUsernameAndRole(value: string, role: string): Promise<UserModel | null>;
    getLatestWithLock(entityManager: EntityManager): Promise<UserModel | null>;
    requestLogout(userId: string, userRole: string): Promise<boolean>;
}
