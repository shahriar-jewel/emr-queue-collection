import { AppDataSource } from "../../../../init";
import { IRoleRepository } from "../interfaces/role.interface";
import { RoleModel } from "../models/role.model";

export class RoleRepository implements IRoleRepository {
    private roleModel = AppDataSource.getRepository(RoleModel);

    public async getByName(name: string): Promise<RoleModel> {
        try {
            const roleRecord = await this.roleModel.findOne({ where: { name } });
            return roleRecord;
        } catch (error) {
            console.error("Error in getByName:", error);
            throw new Error("Error retrieving role by name");
        }
    }

    public async create(roleData: Partial<RoleModel>): Promise<RoleModel> {
        try {
            const newRole = this.roleModel.create(roleData);
            return await this.roleModel.save(newRole);
        } catch (error) {
            console.error("Error in create:", error);
            throw new Error("Error creating role");
        }
    }

    public async getAll(): Promise<RoleModel[]> {
        try {
            const roles = await this.roleModel.find({ where: { status: true } });
            return roles;
        } catch (error) {
            console.error("Error in getAll:", error);
            throw new Error("Error retrieving all roles");
        }
    }
}
