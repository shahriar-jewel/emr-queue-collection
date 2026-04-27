import { IBackOfficeRepository } from "../interfaces/back-office.interface";

export class BackOfficeService {
    private backOfficeRepository: IBackOfficeRepository;

    constructor(backOfficeRepository: IBackOfficeRepository) {
        this.backOfficeRepository = backOfficeRepository;
    }

    public async getLocations(cityId: string): Promise<any> {
        try {
            return await this.backOfficeRepository.getLocationsByCityId(cityId);
        } catch (error) {
            throw new Error(error.message);
        }
    }

    public async getCities(): Promise<any> {
        try {
            return await this.backOfficeRepository.getCities();
        } catch (error) {
            throw new Error(error.message);
        }
    }

    public async getCategories(): Promise<any> {
        try {
            return await this.backOfficeRepository.getCategories();
        } catch (error) {
            throw new Error(error.message);
        }
    }

    public async getClasses(categoryId: string): Promise<any> {
        try {
            return await this.backOfficeRepository.getClassesByCategoryId(categoryId);
        } catch (error) {
            throw new Error(error.message);
        }
    }

    public async getSubjects(classId: string): Promise<any> {
        try {
            return await this.backOfficeRepository.getSubjectsByClassId(classId);
        } catch (error) {
            throw new Error(error.message);
        }
    }
}
