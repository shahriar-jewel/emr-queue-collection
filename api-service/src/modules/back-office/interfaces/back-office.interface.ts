export interface IBackOfficeRepository {
    getLocationsByCityId(cityId: string): Promise<any>;
    getCities(): Promise<any>;
    getCategories(): Promise<any>;
    getClassesByCategoryId(categoryId: string): Promise<any>;
    getSubjectsByClassId(classId: string): Promise<any>;
}