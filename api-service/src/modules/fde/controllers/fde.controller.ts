import fs from "fs";
import { Config } from "../../../core/Config";
import { Controller } from "../../../core/Controller";
import { io } from "../../../utils/socket";
import { TokenService } from "../../token/services/token.service";
import { NurseService } from "../../nurse/services/nurse.service";
import { DashboardService } from "../../dashboard/services/dashboard.service";

const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class FDEController extends Controller {
    private tokenService: TokenService;
    private nurseService: NurseService;
    private dashboardService: DashboardService;

    constructor() {
        super();
        this.tokenService = this.getService("TokenService");
        this.nurseService = this.getService("NurseService");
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
            console.error("[FDEController] Socket.io not initialized yet");
            return;
        }

        io.on("connection", (socket) => {
            console.log("[FDEController] Client connected:", socket.id);

            socket.on("requestActiveTokens", async () => {
                try {
                    console.log(`[FDEController] Client ${socket.id} requested active tokens`);
                    const tokens = await this.tokenService.getActiveTodayTokens();
                    io.emit("activeTokensUpdated", { tokens });
                } catch (error) {
                    console.error("[FDEController] Error sending active tokens:", error);
                }
            });

            socket.on("requestCheckedTokens", async () => {
                try {
                    console.log(`[FDEController] Client ${socket.id} requested checked tokens`);
                    const tokens = await this.tokenService.getCheckedTokens();
                    io.emit("checkedTokensUpdated", { tokens });
                } catch (error) {
                    console.error("[FDEController] Error sending active tokens:", error);
                }
            });

            socket.on("markTokenChecked", async (data: { tokenId: string }) => {
                try {
                    console.log(`[FDEController] Client ${socket.id} requested mark token as checked`);
                    const token = await this.tokenService.markTokenChecked(data.tokenId);
                    if (!token) {
                        io.emit("tokenCheckError", { message: "Token not found" })
                        return
                    }
                    const activeTokens = await this.tokenService.getActiveTodayTokens();
                    io.emit("activeTokensUpdated", { tokens: activeTokens });

                    const checkedTokens = await this.tokenService.getCheckedTokens();
                    io.emit("checkedTokensUpdated", { tokens: checkedTokens });

                    io.emit("tokenCheckedSuccess")
                } catch (error) {
                    console.error("Mark token checked error:", error)
                    io.emit("tokenCheckError", { message: "Failed to mark token as checked" })
                }
            });

            socket.on("bulkAssignToQueue", async (data: { tokenIds: string[] }) => {
                try {
                    const { success, message, nurses, assignedCount } = await this.tokenService.bulkAssignToQueue(data.tokenIds);
                    if (success) {
                        const tokens = await this.tokenService.getCheckedTokens();
                        const queueState = await this.broadcastFDEQueueUpdate();
                        const dashboardQueueUpdate = await this.dashboardService.getDashboardQueueState();
                        io.emit("checkedTokensUpdated", { tokens })
                        io.emit("bulkAssignSuccess")
                        io.emit("liveDashboardDataUpdated", dashboardQueueUpdate);
                        io.emit("queueUpdated", queueState);

                    } else {
                        socket.emit("bulkAssignError", { message })
                    }
                } catch (error) {
                    console.error("Failed to assign tokens to queue:", error)
                    socket.emit("bulkAssignError", { message: "Failed to assign tokens to queue" })
                }
            });

            socket.on("requestFDEQueueUpdate", async () => {
                await this.broadcastFDEQueueUpdate();
            });
        });
    }

    /**
     * Broadcast FDE queue update to all clients
     */
    public async broadcastFDEQueueUpdate(): Promise<any> {
        if (!io) {
            console.error("[FDEController] Socket.io not initialized yet");
            return;
        }

        try {
            const waitingPatients = await this.tokenService.fetchWaitingPatients();
            const totalPatients = await this.tokenService.fetchTodayTotalPatients();
            const nurses = await this.nurseService.getAll();

            const payload = {
                ...nurses,
                totalPatients,
                waitingPatients,
            };

            io.emit("queueUpdated", payload);
            console.log(`[FDEController] Broadcasted FDE queue update.`);
            return payload;
        } catch (error) {
            console.error("[FDEController] Failed to broadcast FDE queue update:", error);
        }
    }
}
