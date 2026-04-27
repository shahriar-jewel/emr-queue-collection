import { createResponse } from "../../../utils/response";
import { Controller } from "../../../core/Controller";
import { HttpRequest } from "../../../core/Types";
import { HttpResponse } from "../../../core/Types";
import { NextFunc } from "../../../core/Types";
import { BackOfficeService } from "../services/back-office.service";

export class BackOfficeController extends Controller {
    private backOfficeService: BackOfficeService;
    private auth = { private: true, public: false };

    constructor() {
        super();
        this.backOfficeService = this.getService("BackOfficeService");
    }

    public onRegister(): void {
        this.onGet("/locations", [], this.auth.public, this.getLocationsByCityId);
        this.onGet("/cities", [], this.auth.public, this.getAllActiveCities);
        this.onGet("/categories", [], this.auth.public, this.getAllActiveCategories);
        this.onGet("/categories/:categoryId/classes", [], this.auth.public, this.getClassesByCategoryId);
        this.onGet("/classes/:classId/subjects", [], this.auth.public, this.getSubjectsByClassId);
    }

    public async getLocationsByCityId(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const cityId = typeof req.query.cityId === "string" ? req.query.cityId : undefined;
            const result = await this.backOfficeService.getLocations(cityId);
            return resp.json(createResponse(200, "Location Data!", { locations : result }));
        } catch (error) {
            return resp.json(createResponse(500, error.message, {}));
        }
    }

    public async getAllActiveCities(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const result = await this.backOfficeService.getCities();
            return resp.json(createResponse(200, "City Data!", { cities : result }));
        } catch (error) {
            return resp.json(createResponse(500, error.message, {}));
        }
    }

    public async getAllActiveCategories(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const result = await this.backOfficeService.getCategories();
            return resp.json(createResponse(200, "Category Data!", { categories : result }));
        } catch (error) {
            return resp.json(createResponse(500, error.message, {}));
        }
    }

    public async getClassesByCategoryId(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const categoryId = typeof req.params.categoryId === "string" ? req.params.categoryId : undefined;
            const result = await this.backOfficeService.getClasses(categoryId);
            return resp.json(createResponse(200, "Class Data!", { classes : result }));
        } catch (error) {
            return resp.json(createResponse(500, error.message, {}));
        }
    }

    public async getSubjectsByClassId(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const classId = typeof req.params.classId === "string" ? req.params.classId : undefined;
            const result = await this.backOfficeService.getSubjects(classId);
            return resp.json(createResponse(200, "Subject Data!", { subjects : result }));
        } catch (error) {
            return resp.json(createResponse(500, error.message, {}));
        }
    }
}