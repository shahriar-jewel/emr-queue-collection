import { io } from "../../../utils/socket";
import { Controller } from "../../../core/Controller";
import { SignUpService } from "../services/signup.service";
import { FDEController } from "../../fde/controllers/fde.controller";
import { Application } from "../../../core/Application";
import { DashboardService } from "../../dashboard/services/dashboard.service";
import { NurseService } from "../../nurse/services/nurse.service";
import { AppDataSource } from "../../../init";

export class SignUpController extends Controller {
    private dashboardService: DashboardService;
    private signupService: SignUpService;
    private nurseService: NurseService;
    private fdeController: FDEController;

    constructor() {
        super();
        this.signupService = this.getService("SignUpService");
        this.dashboardService = this.getService("DashboardService");
        const app = Application.getInstance();
        this.fdeController = app.getController(FDEController);
        this.nurseService = this.getService("NurseService");
    }

    public onRegister(): void {
        this.setupSocketListeners();
    }

    /**
     * Setup socket listeners (called once)
     */
    private setupSocketListeners() {
        if (!io) {
            console.error("[SignUpController] Socket.io not initialized yet");
            return;
        }

        io.on("connection", (socket) => {
            console.log("[SignUpController] Client connected:", socket.id);

            socket.on("requestLogout", async (data: { userId: string, userRole: string }) => {
                await this.requestLogout(data.userId, data.userRole);
            });

        });
    }

    /**
     * Broadcast Nurse queue update to all clients
     */
    public async requestLogout(userId: string, userRole: string): Promise<any> {
        if (!io) {
            console.error("[SignUpController] Socket.io not initialized yet");
            return;
        }

        try {
            const isLoggedOut = await this.signupService.requestLogout(userId, userRole);
            if (isLoggedOut) {
                io.emit("logoutSuccess", { success: true });

                const queueState = await this.fdeController.broadcastFDEQueueUpdate();
                io.emit("queueUpdated", queueState);

                const dashboardQueueUpdated = await this.dashboardService.getDashboardQueueState();
                io.emit("liveDashboardDataUpdated", dashboardQueueUpdated);

                const nurseRepo = AppDataSource.getRepository("NurseModel");
                const nurses = await nurseRepo.find({ });

                if (nurses.length > 0) {
                    await Promise.all(
                        nurses.map(async (nurse: any) => {
                            const nurseQueueState = await this.nurseService.getNurseQueueState(nurse.userId);
                            io.emit(`nurseQueueUpdated-${nurse.userId}`, nurseQueueState);
                        })
                    );
                }
            }
        } catch (error) {
            console.error("[SignUpController] Failed to logout:", error);
            io.emit("logoutSuccess", { success: false });
            throw error;
        }
    }
}
