import { AppDataSource } from "../../../init";
import { IBackOfficeRepository } from "../interfaces/back-office.interface";

export class BackOfficeRepository implements IBackOfficeRepository {
    public async getLocationsByCityId(cityId: string): Promise<any[]> {
        const result = await AppDataSource.query(
            `SELECT "locationId", "cityId", "name" FROM locations WHERE "cityId" = $1 AND status = true ORDER BY "createdAt" DESC`,
            [cityId]
        );
        return result;
    }

    public async getCities(): Promise<any[]> {
        const result = await AppDataSource.query(
            `SELECT "cityId", "name" FROM cities WHERE status = true ORDER BY "createdAt" DESC`
        );
        return result;
    }

    public async getCategories(): Promise<any[]> {
        const result = await AppDataSource.query(
            `SELECT "categoryId", "name" FROM categories WHERE status = true ORDER BY "createdAt" DESC`
        );
        return result;
    }

    public async getClassesByCategoryId(categoryId: string): Promise<any[]> {
        const result = await AppDataSource.query(
            `SELECT "classId", "categoryId", "name" FROM classes WHERE "categoryId" = $1 AND status = true ORDER BY "createdAt" DESC`,
            [categoryId]
        );
        return result;
    }

    public async getSubjectsByClassId(classId: string): Promise<any[]> {
        const result = await AppDataSource.query(
            `SELECT "subjectId", "classId", "name" FROM subjects WHERE "classId" = $1 AND status = true ORDER BY "createdAt" DESC`,
            [classId]
        );
        return result;
    }
}
