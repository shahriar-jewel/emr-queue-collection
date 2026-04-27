import fs from "fs";
import { Config } from "../../../core/Config";
import { Controller } from "../../../core/Controller";
import { HttpRequest, HttpResponse, NextFunc } from "../../../core/Types";
import { GuardianService } from "../services/guardian.service";
import { validationMiddleware } from "../../../validators/form.validation";
import { CreateGuardianDto } from "../dtos/guardian.dto";
import { createResponse } from "../../../utils/response";
import { CreateTuitionPostDto } from "../dtos/create-tuition-post.dto";
import { AppDataSource } from "../../../init";

const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class GuardianController extends Controller {
    private auth = { private: true, public: false };
    private guardianService: GuardianService;

    constructor() {
        super();
        this.guardianService = this.getService("GuardianService");
    }

    public onRegister(): void {
        this.onPost("/guardian/tutor-requests", [validationMiddleware(CreateTuitionPostDto, 'api')], this.auth.private, this.requestTutor);
        this.onGet("/guardian/dashboard/job-stats", [], this.auth.private, this.showJobStats);
    }

    public async requestTutor(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const data = req.body;
            const userId = req.user.userId;

            const entityManager = AppDataSource.manager;

            const guardian = await this.guardianService.findGuardianByUserId(userId, entityManager);
            if (!guardian) {
                return resp.json(createResponse(404, "Guardian not found"));
            }

            const postPayload = {
                ...data,
                guardianId: guardian.guardianId,
                userId: guardian.userId,
            };

            const result = await this.guardianService.createTuitionPostWithSubjects(postPayload, entityManager);

            return resp.json(createResponse(200, "Tuition post created successfully", result));
        } catch (error) {
            console.error(error);
            return resp.json(createResponse(500, "Unable to create the tuition post. Please try again or contact the administrator."));

        }
    }

    public async showJobStats(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        return resp.json(createResponse(200, "data."));
    }
}
