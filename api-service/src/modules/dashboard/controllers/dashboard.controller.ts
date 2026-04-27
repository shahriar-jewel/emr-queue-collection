import fs from "fs";
import { Config } from "../../../core/Config";
import { Controller } from "../../../core/Controller";
import { io } from "../../../utils/socket";
import { NurseService } from "../../nurse/services/nurse.service";
import { FDEController } from "../../fde/controllers/fde.controller";
import { Application } from "../../../core/Application";
import { DoctorService } from "../../doctor/services/doctor.service";
import { DashboardService } from "../services/dashboard.service";
import { AppDataSource } from "../../../init";
import { DailyTokenModel, TokenStatus } from "../../token/models/token.model";
import { NursePatientModel } from "../../nurse/models/nurse-patient.model";
import { DoctorPatientModel } from "../../doctor/models/doctor-patient.model";
import { NurseModel } from "../../nurse/models/nurse.model";
import { DoctorModel } from "../../doctor/models/doctor.model";
import { In } from "typeorm";

export class DashboardController extends Controller {
    private dashboardService: DashboardService;

    constructor() {
        super();
        this.dashboardService = this.getService("DashboardService");
    }

    public onRegister(): void {
        this.setupSocketListeners();
    }

    /**
     * Setup socket listeners (called once)
     */
    private setupSocketListeners() {
        if (!io) {
            console.error("[DashboardController] Socket.io not initialized yet");
            return;
        }

        io.on("connection", (socket) => {
            console.log("[DashboardController] Client connected:", socket.id);

            socket.on("requestLiveDashboardData", async () => {
                await this.broadcastDashboardQueueUpdate();
            });

        });
    }

    /**
     * Broadcast Dashboard queue update
     */
    public async broadcastDashboardQueueUpdate(): Promise<any> {
        if (!io) {
            console.error("[DashboardController] Socket.io not initialized yet");
            return;
        }

        try {
            const dashboardQueueState = await this.dashboardService.getDashboardQueueState();
            io.emit("liveDashboardDataUpdated", dashboardQueueState);
            console.log(`[DashboardController] Broadcasted Dashboard queue update.`);
            return dashboardQueueState;
        } catch (error) {
            console.error("[DashboardController] Failed to broadcast dashboard queue update:", error);
            throw error;
        }
    }
}
