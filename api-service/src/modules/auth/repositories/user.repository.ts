import { AppDataSource } from "../../../init";
import { Brackets, EntityManager } from "typeorm";
import { IUserRepository } from "../interfaces/user.interface";
import { UserModel } from "../models/user.model";
import { NurseModel } from "../../nurse/models/nurse.model";
import { DoctorModel } from "../../doctor/models/doctor.model";

export class UserRepository implements IUserRepository {
    private userModel = AppDataSource.getRepository(UserModel);
    private nurseModel = AppDataSource.getRepository(NurseModel);
    private doctorModel = AppDataSource.getRepository(DoctorModel);

    public async create(
        userData: Partial<UserModel>,
        entityManager: EntityManager,
    ): Promise<UserModel> {
        try {
            const newPatient = entityManager.create(UserModel, userData);
            return await entityManager.save(newPatient);
        } catch (error) {
            console.error("Error in create:", error);
            throw new Error("Error creating user");
        }
    }

    public async getLatestWithLock(entityManager: EntityManager): Promise<UserModel | null> {
        return await entityManager.findOne(UserModel, {
            // order: { userId: "DESC" },
            lock: { mode: "pessimistic_write" },
            where: {},
        })
    }

    async findByUsernameAndRole(value: string, role: string): Promise<UserModel | null> {
        try {
            return await this.userModel
                .createQueryBuilder("users")
                .where("users.role = :role", { role })
                .andWhere(
                    new Brackets((qb) => {
                        qb.where("users.username = :value", { value });
                    })
                )
                .getOne();
        } catch (error) {
            console.error(`Error fetching user by phone/email [${value}]:`, error);
            throw new Error("Failed to fetch user by phone or email.");
        }
    }

    async requestLogout(userId: string, userRole: string): Promise<boolean> {
        try {
            if(userRole === 'doctor') {
                const doctor = await this.doctorModel.findOne({ where: { userId } });
                if(doctor) {
                    doctor.isAvailable = false;
                    await this.doctorModel.save(doctor);
                    return true;
                }
            } else if (userRole === 'nurse') {
                const nurse = await this.nurseModel.findOne({ where: { userId } });
                if(nurse) {
                    nurse.isAvailable = false;
                    await this.nurseModel.save(nurse);
                    return true;
                }
            }

            return false;
            
        } catch (error) {
            console.error(`Error logout`, error);
            throw new Error("Failed to logout");
        }
    }
}
