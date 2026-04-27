import { Config } from "../../../../core/Config";
import fs from "fs";
import { IRoleRepository } from "../interfaces/role.interface";
import { RoleModel } from "../models/role.model";

const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class RoleService {
    private roleRepository: IRoleRepository;

    constructor(roleRepository: IRoleRepository) {
        this.roleRepository = roleRepository;
    }

    public async getByName(name: string): Promise<RoleModel> {
        try {
            return await this.roleRepository.getByName(name);
        } catch (error) {
            return null;
        }
    }

    public async createRole(roleData: Partial<RoleModel>): Promise<RoleModel> {
        try {
            return await this.roleRepository.create(roleData);
        } catch (error) {
            throw new Error("Error creating role");
        }
    }

    public async getAllRoles(): Promise<RoleModel[]> {
        try {
            return await this.roleRepository.getAll();
        } catch (error) {
            console.error("Error fetching all roles:", error.message);
            throw new Error(error.message);
        }
    }
}
