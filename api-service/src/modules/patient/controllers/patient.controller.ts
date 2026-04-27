import fs from "fs";
import { Config } from "../../../core/Config";
import { Controller } from "../../../core/Controller";
import { HttpRequest, HttpResponse, NextFunc } from "../../../core/Types";
import { validationMiddleware } from "../../../validators/form.validation";
import { createResponse } from "../../../utils/response";

const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class PatientController extends Controller {
    private auth = { private: true, public: false };
    // private guardianService: GuardianService;

    constructor() {
        super();
        // this.guardianService = this.getService("GuardianService");
    }

    public onRegister(): void {
        this.onGet("/", [], this.auth.public, this.searchPatient);
    }

    public async searchPatient(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const { patientId } = req.params;

            if (!patientId) {
                return resp.status(400).json({ error: "Patient ID is required" });
            }

            const patient = 'Noman'
            // const patient = await tokenService.searchPatient(patientId);

            if (patient) {
                resp.json({ patient })
            } else {
                resp.status(404).json({ error: "Patient not found. Please check the Patient ID and try again." })
            }
        } catch (error) {
            console.error("Token search patient error:", error)
            resp.status(500).json({ error: "Internal server error" })
        }
    }

    public async showJobStats(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        return resp.json(createResponse(200, "data."));
    }
}
