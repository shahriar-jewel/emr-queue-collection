import { UserModel } from "../models/user.model";

export interface IUserRepository {
    create(userData: any): Promise<UserModel>;
}