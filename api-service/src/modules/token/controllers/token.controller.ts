import { Controller } from "../../../core/Controller";
import { HttpRequest, HttpResponse, NextFunc } from "../../../core/Types";
import { PatientService } from "../../patient/services/patient.service";
import { TokenService } from "../services/token.service";
import { FDEController } from "../../fde/controllers/fde.controller";
import { NurseService } from "../../nurse/services/nurse.service";

export class TokenController extends Controller {
    private auth = { private: true, public: false };
    private patientService: PatientService;
    private tokenService: TokenService;
    private nurseService: NurseService;
    private fdeController: FDEController;

    constructor() {
        super();
        this.patientService = this.getService("PatientService");
        this.tokenService = this.getService("TokenService");
        this.nurseService = this.getService("NurseService");
        this.fdeController = new FDEController();
    }

    public onRegister(): void {
        this.onGet("/token/search-patient/:search", [], this.auth.public, this.searchPatient);
        this.onPost("/token/generate-token", [], this.auth.public, this.generateToken);
    }

    /**
     * Search patient using phbl / empId / phone
     */
    public async searchPatient(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const { search } = req.params;
            if (!search) {
                return resp.status(400).json({ error: "Search criteria is required" });
            }

            const sanitizedSearch = this.sanitizeSearchInput(search);
            const patient = await this.patientService.fetchPatient(sanitizedSearch);

            if (!patient) {
                return resp.status(404).json({ error: "Patient not found. Please check the ID or phone number." });
            }

            return resp.json({ patient });
        } catch (error) {
            console.error("TokenController.searchPatient error:", error);
            return resp.status(500).json({ error: "Internal server error" });
        }
    }

    /**
     * Generate token for patient
     */
    public async generateToken(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const { phbl } = req.body;
            if (!phbl) {
                return resp.status(400).json({ error: "Patient PHBL is required" });
            }

            const patient = await this.patientService.fetchPatient(phbl);
            if (!patient) {
                return resp.status(404).json({ error: "Patient not found." });
            }

            const noOfActiveTokens = await this.tokenService.countActiveTokens();
            if (noOfActiveTokens > 30) {
                return resp.status(429).json({
                    error: "বর্তমানে সর্বোচ্চ সংখ্যক রোগী কিউতে রয়েছে। অনুগ্রহ করে কিছুক্ষণ পরে চেষ্টা করুন।"
                });
            }

            const isTokenExists = await this.tokenService.isTokenExists(phbl);
            if (isTokenExists)
                return resp.status(409).json({ error: "Patient has already been assigned a token for today!" });

            const tokenResult = await this.tokenService.handleTokenGeneration(patient);
            // if(tokenResult?.isNewToken) {
            //     const message: string = encodeURIComponent("Your Token No is " + tokenResult?.tokenNumber + " and Estimated Appointment time is " + tokenResult.appointmentTime);
            //     const smsUrl = `${APP_CONFIG.smsApiBaseUrl}?key=${APP_CONFIG.smsApiKey}&to=${tokenResult?.patient?.phone}&text=${message}`;
            //     const smsRes = await axios.get(smsUrl);
            // }

            // After token generation, broadcast the updated FDE queue
            await this.fdeController.broadcastFDEQueueUpdate();

            return resp.json({ ...tokenResult });
        } catch (error) {
            console.error("TokenController.generateToken error:", error);
            return resp.status(500).json({ error: error.message });
        }
    }

    private sanitizeSearchInput(value: string): string {
        return value.trim().replace(/[^a-zA-Z0-9@.\-_]/g, "");
    }
}
