import { RoleModel } from "../models/role.model";

export interface IRoleRepository {
    getByName(name: string): Promise<RoleModel>;
    getAll(): Promise<RoleModel[]>;
    create(roleData: Partial<RoleModel>): Promise<RoleModel>;
}
