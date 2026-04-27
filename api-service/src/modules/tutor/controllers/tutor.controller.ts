import fs from "fs";
import { Config } from "../../../core/Config";
import { Controller } from "../../../core/Controller";
import { HttpRequest, HttpResponse, NextFunc } from "../../../core/Types";
import { createResponse } from "../../../utils/response";
import { TutorService } from "../services/tutor.service";

const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class TutorController extends Controller {
    private auth = { private: true, public: false };
    private tutorService: TutorService;

    constructor() {
        super();
        this.tutorService = this.getService("TutorService");
    }

    public onRegister(): void {
        this.onPost("/tutor-requests", [], this.auth.public, this.requestTutor);
    }

    public requestTutor(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        const token = req.headers["authorization"];
        console.log(token)
        return resp.status(200).json({ message: "Welcome to Tuition Base V1 API engine!" });
    }
}
