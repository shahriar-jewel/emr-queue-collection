import { AppDataSource } from "../../../../init"; // Import your data source
import { OtpModel } from "../models/otp.model";
import { IUserRepository } from "../interfaces/user-repository.interface";
import { UserModel } from "../models/user.model";
import { QueryRunner } from "typeorm";
import { ProviderModel } from "../models/provider.model";

export class UserRepository implements IUserRepository {
    private userModel = AppDataSource.getRepository(UserModel); // Use AppDataSource
    private providerModel = AppDataSource.getRepository(ProviderModel); // Use AppDataSource

    public async getByEmpId(empId: string): Promise<UserModel> {
        try {
            const userRecord = await this.userModel.findOne({ where: { empId } });
            return userRecord;
        } catch (error) {
            console.error("Error in getByEmpId:", error);
            throw new Error("Error retrieving user by empId");
        }
    }

    public async createUser(userData: Partial<UserModel>, queryRunner: QueryRunner = null): Promise<UserModel> {
        try {
            const userModel = queryRunner ? queryRunner.manager.getRepository(UserModel) : this.userModel;
            const newUser = userModel.create(userData);
            return await userModel.save(newUser);
        } catch (error) {
            console.error("Error in create:", error);
            throw new Error("Error creating user");
        }
    }

    public async createProvider(providerData: Partial<ProviderModel[]>, queryRunner: QueryRunner = null): Promise<ProviderModel[]> {
        try {
            const providerModel = queryRunner ? queryRunner.manager.getRepository(ProviderModel) : this.providerModel;
            const newProvider = providerModel.create(providerData);
            return await providerModel.save(newProvider);
        } catch (error) {
            console.error("Error in create:", error);
            throw new Error("Error creating provider service");
        }
    }

    public async getUserWithRole(empId: string): Promise<any> {
        try {
            const query = `
                SELECT
                    u.emp_id AS "empId",
                    u.name AS "userName",
                    u.email AS "email",
                    r.name AS "roleName",
                    r.description AS "roleDescription"
                FROM
                    user_model u
                LEFT JOIN
                    role_model r ON u.role_id = r.id
                WHERE
                    u.emp_id = $1
            `;

            const result = await AppDataSource.query(query, [empId]);
            return result;
        } catch (error) {
            console.error("Error in getUserWithRole:", error);
            throw new Error("Error fetching user with role");
        }
    }
}
