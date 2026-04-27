import fs from "fs";
import jwt from "jsonwebtoken";

import { Config } from "../../../core/Config";
import { Controller } from "../../../core/Controller";
import { HttpRequest, HttpResponse, NextFunc } from "../../../core/Types";
import { createResponse } from "../../../utils/response";
import { SignInService } from "../services/signin.service";
import { AppDataSource } from "../../../init";
import { io } from "../../../utils/socket";
import { FDEController } from "../../fde/controllers/fde.controller";
import { Application } from "../../../core/Application";
import { DashboardService } from "../../dashboard/services/dashboard.service";
import { NurseService } from "../../nurse/services/nurse.service";

const APP_CONFIG: Config = new Config(
    JSON.parse(fs.readFileSync("config.json").toString())
);

export class SignInController extends Controller {

    private auth = { private: true, public: false };

    private signInService: SignInService;
    private nurseService: NurseService;
    private fdeController: FDEController;
    private dashboardService: DashboardService;

    constructor() {
        super();

        this.signInService = this.getService("SignInService");
        this.nurseService = this.getService("NurseService");
        this.dashboardService = this.getService("DashboardService");

        const app = Application.getInstance();
        this.fdeController = app.getController(FDEController);
    }

    public onRegister(): void {
        this.onPost(
            "/auth/login",
            [],
            this.auth.public,
            this.login
        );
    }

    public async login(
        req: HttpRequest,
        resp: HttpResponse,
        next: NextFunc
    ) {
        try {
            const { username, password, selectedRole, room } = req.body;

            // 1. Find user
            const user = await this.signInService.findUserByUsernameAndRole(
                username,
                selectedRole
            );

            if (!user) {
                return resp.json(
                    createResponse(404, "Credentials not found!", {})
                );
            }

            // 2. Validate password
            const hashedPassword = this.signInService.digestPassword(password);
            if (user.password !== hashedPassword) {
                return resp.json(
                    createResponse(404, "Password mismatched!", {})
                );
            }

            let nurseRepo = AppDataSource.getRepository("NurseModel");
            let doctorRepo = AppDataSource.getRepository("DoctorModel");
            const nurses = await nurseRepo.find({});

            if (selectedRole === "nurse" && room) {
                // Find nurse(s) with the same room
                const nursesWithRoom = await nurseRepo.find({ where: { roomNo: room } });

                // Check if any of them are currently available
                const occupiedNurse = nursesWithRoom.find(n => n.isAvailable);

                console.log(occupiedNurse)

                if (occupiedNurse && occupiedNurse.userId !== user.id) {
                    
                    return resp.json(
                        createResponse(400, `Room ${room} is occupied by ${occupiedNurse.name}`, {})
                    );
                }
            }

            // 3. Update availability based on role
            if (selectedRole === "nurse") {
                const nurse = await nurseRepo.findOne({
                    where: { userId: user.id }
                });

                if (nurse) {
                    nurse.isAvailable = true;
                    if (room) nurse.roomNo = room;
                    await nurseRepo.save(nurse);
                }
            }

            if (selectedRole === "doctor") {
                const doctor = await doctorRepo.findOne({
                    where: { userId: user.id }
                });

                if (doctor) {
                    doctor.isAvailable = true;
                    await doctorRepo.save(doctor);
                }
            }

            try {
                const queueState = await this.fdeController.broadcastFDEQueueUpdate();
                io.emit("queueUpdated", queueState);

                const dashboardQueueUpdated = await this.dashboardService.getDashboardQueueState();
                io.emit("liveDashboardDataUpdated", dashboardQueueUpdated);

                // if (nurses.length > 0) {
                //     await Promise.all(
                //         nurses.map(async (nurse: any) => {
                //             const nurseQueueState = await this.nurseService.getNurseQueueState(nurse.userId);
                //             io.emit(`nurseQueueUpdated-${nurse.userId}`, nurseQueueState);
                //         })
                //     );
                // }
            } catch (socketError) {
                console.error(
                    "Socket update failed during login:",
                    socketError
                );
            }

            // 5. Generate JWT
            const token = await this.generateToken(
                user.id,
                user.username,
                user.role
            );

            // 6. Return success response
            return resp.json({
                id: user.id,
                role: user.role,
                username: user.username,
                name: user.name,
                token
            });

        } catch (error: any) {
            console.error("Login error:", error);
            return resp.json(
                createResponse(400, error.message || "Login failed", {})
            );
        }
    }

    private async generateToken(
        userId: string,
        username: string,
        role: string
    ): Promise<string> {
        return jwt.sign(
            { userId, username, role },
            APP_CONFIG.authSecret as string,
            { expiresIn: "1d" }
        );
    }
}
