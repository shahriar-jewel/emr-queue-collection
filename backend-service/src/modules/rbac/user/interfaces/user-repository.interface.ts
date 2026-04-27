import { QueryRunner } from "typeorm";
import { UserModel } from "../models/user.model";
import { ProviderModel } from "../models/provider.model";

export interface IUserRepository {
    getByEmpId(empId: string): Promise<UserModel>;
    createUser(userData: Partial<UserModel>, queryRunner: QueryRunner | null): Promise<UserModel>;
    createProvider(providerData: Partial<ProviderModel[]>, queryRunner: QueryRunner | null): Promise<ProviderModel[]>;
}
