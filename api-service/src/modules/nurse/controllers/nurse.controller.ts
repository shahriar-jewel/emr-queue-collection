import fs from "fs";
import { Config } from "../../../core/Config";
import { Controller } from "../../../core/Controller";
import { io } from "../../../utils/socket";
import { NurseService } from "../../nurse/services/nurse.service";
import { FDEController } from "../../fde/controllers/fde.controller";
import { Application } from "../../../core/Application";
import { DoctorService } from "../../doctor/services/doctor.service";
import { DashboardService } from "../../dashboard/services/dashboard.service";

const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class NurseController extends Controller {
    private nurseService: NurseService;
    private doctorService: DoctorService;
    private dashboardService: DashboardService;
    private fdeController: FDEController;

    constructor() {
        super();
        this.nurseService = this.getService("NurseService");
        this.doctorService = this.getService("DoctorService");
        this.dashboardService = this.getService("DashboardService");
        const app = Application.getInstance();
        this.fdeController = app.getController(FDEController);
    }

    public onRegister(): void {
        this.setupSocketListeners();
    }

    /**
 * Setup socket listeners (called once)
 */
    private setupSocketListeners() {
        if (!io) {
            console.error("[NurseController] Socket.io not initialized yet");
            return;
        }

        io.on("connection", (socket) => {
            console.log("[NurseController] Client connected:", socket.id);

            socket.on("requestNurseQueueUpdate", async (data: { userId: string }) => {
                await this.broadcastNurseQueueUpdate(data.userId);
            });

            socket.on("startPatientCare", async (data: { nursePatientId: string, userId: string }) => {
                await this.startPatientCare(data.nursePatientId, data.userId);
            });

            socket.on("assignPatientToDoctor", async (data: { nursePatientId: string; doctorId: string; tokenId: string, userId: string, nurseAdvice: string, patientHeight: string, patientWeight: string }) => {
                try {
                    await this.assignPatientToDoctor(data.nursePatientId, data.doctorId, data.tokenId, data.userId, data.nurseAdvice, data.patientHeight, data.patientWeight);
                } catch (error) {
                    console.error("Assign patient to doctor error:", error)
                    socket.emit("doctorAssignmentError", { message: "Internal server error" })
                }
            })
            socket.on("markPatientAsEmergency", async (data: { nursePatientId: string, userId: string }) => {
                await this.markPatientAsEmergency(data.nursePatientId, data.userId);
            });

            socket.on("cancelPatientFromNurse", async (data: { nursePatientId: string, nurseId: string, nurseUserId: string, cancelReason: string }) => {
                await this.cancelPatientFromNurse(data.nursePatientId, data.nurseId, data.nurseUserId, data.cancelReason);
            });

            socket.on("callNextPatientToNurse", async (data: { userId: string }) => {
                try {
                    const {success, message} = await this.nurseService.assignPatientToNurse(data.userId);
                    if (success) {
                        const queueState = await this.fdeController.broadcastFDEQueueUpdate();
                        const nurseQueueState = await this.broadcastNurseQueueUpdate(data?.userId); // this will broadcast to nurse based on nurse userId
                        const dashboardQueueUpdated = await this.dashboardService.getDashboardQueueState();
                        io.emit("liveDashboardDataUpdated", dashboardQueueUpdated)
                        io.emit("queueUpdated", queueState)
                        io.emit(`nurseQueueUpdated-${message.userId}`, nurseQueueState)
                        io.emit("callNextPatientSuccess")
                        
                    } else {
                        io.emit("callNextPatientError", { message })
                    }
                } catch (error) {
                    console.error("Assign patient to nurse error:", error)
                    io.emit("callNextPatientError", { message: "Internal server error" })
                }
            })

        });
    }

    /**
     * Broadcast Nurse queue update to all clients
     */
    public async broadcastNurseQueueUpdate(userId: string): Promise<any> {
        if (!io) {
            console.error("[NurseController] Socket.io not initialized yet");
            return;
        }

        try {
            const queueState = await this.nurseService.getNurseQueueState(userId);
            io.emit(`nurseQueueUpdated-${userId}`, queueState);
            console.log(`[NurseController] Broadcasted Nurse queue update.`);
            return queueState;
        } catch (error) {
            console.error("[NurseController] Failed to broadcast nurse queue update:", error);
            throw error;
        }
    }
    /**
     * Start patient care
     */
    public async startPatientCare(nursePatientId: string, userId: string): Promise<any> {
        if (!io) {
            console.error("[NurseController] Socket.io not initialized yet");
            return;
        }

        try {
            const success = await this.nurseService.startPatientCare(nursePatientId, userId);
            if (success) {
                if (this.fdeController) {
                    await this.fdeController.broadcastFDEQueueUpdate();
                }
                const nurseQueueState = await this.nurseService.getNurseQueueState(userId);
                io.emit(`nurseQueueUpdated-${userId}`, nurseQueueState)
                return true;
            }
            return false;
        } catch (error) {
            console.error("[NurseController] Failed to start nurse care:", error);
            throw error;
        }
    }
    /**
     * Assign patient to doctor
     */
    public async assignPatientToDoctor(nursePatientId: string, doctorId: string, tokenId: string, nurseUserId: string, nurseAdvice: string, height: string, weight: string): Promise<any> {
        if (!io) {
            console.error("[NurseController] Socket.io not initialized yet");
            return;
        }

        try {
            const [success, message] = await this.doctorService.assignPatientToDoctor(nursePatientId, doctorId, tokenId, nurseAdvice, height, weight);
            if (success) {
                // Emit all queue updates
                if (this.fdeController) {
                    await this.fdeController.broadcastFDEQueueUpdate();
                }
                const nurseQueueState = await this.nurseService.getNurseQueueState(nurseUserId);
                io.emit(`nurseQueueUpdated-${nurseUserId}`, nurseQueueState)

                const doctorQueue = await this.doctorService.getDoctorQueueState(message.userId); // Fetch state based on doctor UserId
                io.emit(`doctorQueueUpdated-${message?.userId}`, doctorQueue)

                const dashboardQueueUpdated = await this.dashboardService.getDashboardQueueState();
                io.emit("liveDashboardDataUpdated", dashboardQueueUpdated)

                io.emit("doctorAssignmentSuccess")
            } else {
                io.emit("doctorAssignmentError", {
                    message: message,
                })
            }
        } catch (error) {
            console.error("[NurseController] Failed to assign doctor:", error);
            throw error;
        }
    }
    /**
     * Mark patient as emergency
     */
    public async markPatientAsEmergency(nursePatientId: string, nurseUserId: string): Promise<any> {
        if (!io) {
            console.error("[NurseController] Socket.io not initialized yet");
            return;
        }

        try {
            const success = await this.nurseService.markPatientAsEmergency(nursePatientId);
            if (success) {
                if (this.fdeController) {
                    await this.fdeController.broadcastFDEQueueUpdate();
                }
                const nurseQueueState = await this.nurseService.getNurseQueueState(nurseUserId);
                io.emit(`nurseQueueUpdated-${nurseUserId}`, nurseQueueState)
                return true;
            }
            return false;
        } catch (error) {
            console.error("[NurseController] Failed to mark patient as emergency:", error);
            throw error;
        }
    }
    /**
     * cancel patient
     */
    public async cancelPatientFromNurse(nursePatientId: string, nurseId: string, nurseUserId: string, cancelReason: string): Promise<any> {
        if (!io) {
            console.error("[NurseController] Socket.io not initialized yet");
            return;
        }

        try {
            const success = await this.nurseService.cancelPatientFromNurse(nursePatientId, nurseId, cancelReason);
            if (success) {
                if (this.fdeController) {
                    await this.fdeController.broadcastFDEQueueUpdate();
                }
                const nurseQueueState = await this.nurseService.getNurseQueueState(nurseUserId);
                const dashboardQueueUpdate = await this.dashboardService.getDashboardQueueState();
                io.emit(`nurseQueueUpdated-${nurseUserId}`, nurseQueueState)
                io.emit("patientCancelledFromNurse", { success: true })
                io.emit("liveDashboardDataUpdated", dashboardQueueUpdate);

                return true;
            }
            return false;
        } catch (error) {
            console.error("[NurseController] Failed to cancel:", error);
            throw error;
        }
    }
}
