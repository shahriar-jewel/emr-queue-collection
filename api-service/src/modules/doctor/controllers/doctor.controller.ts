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

export class DoctorController extends Controller {
    private nurseService: NurseService;
    private doctorService: DoctorService;
    private dashboardService: DashboardService;
    private fdeController: FDEController;

    constructor() {
        super();
        this.nurseService = this.getService("NurseService");
        this.dashboardService = this.getService("DashboardService");
        this.doctorService = this.getService("DoctorService");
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
            console.error("[DoctorController] Socket.io not initialized yet");
            return;
        }

        io.on("connection", (socket) => {
            console.log("[DoctorController] Client connected:", socket.id);

            socket.on("requestDoctorQueueUpdate", async (data: { userId: string }) => {
                await this.broadcastDoctorQueueUpdate(data.userId);
            });

            socket.on("callNextPatient", async (data: { doctorId: string }) => {
                await this.callNextPatientForDoctor(data.doctorId);
            });

            socket.on("completeConsultation", async (data: { doctorId: string; patientId: string; prescription: any }) => {
                await this.completeConsultation(data.doctorId, data.patientId, data.prescription);
            });

            socket.on("callSpecificPatient", async (data: { doctorId: string; doctorPatientId: string }) => {
                await this.callSpecificPatientForDoctor(data.doctorId, data.doctorPatientId);
            });

            socket.on("cancelPatientFromDoctor", async (data: { doctorId: string; doctorPatientId: string }) => {
                await this.cancelPatientFromDoctor(data.doctorId, data.doctorPatientId);
            });

            socket.on("toggleDoctorBreak", async (data: { doctorId: string; isOnBreak: boolean }) => {
                await this.toggleDoctorBreak(data.doctorId, data.isOnBreak);
            });

        });
    }

    /**
     * Broadcast Doctor queue update to all clients
     */
    public async broadcastDoctorQueueUpdate(userId: string): Promise<any> {
        if (!io) {
            console.error("[DoctorController] Socket.io not initialized yet");
            return;
        }

        try {
            const queueState = await this.doctorService.getDoctorQueueState(userId);
            io.emit(`doctorQueueUpdated-${userId}`, queueState);
            // io.emit("dashboardQueueUpdated", queueState);
            console.log(`[DoctorController] Broadcasted Doctor queue update.`);
            return queueState;
        } catch (error) {
            console.error("[DoctorController] Failed to broadcast doctor queue update:", error);
            throw error;
        }
    }
    /**
     * Call next patient for doctor
     */
    public async callNextPatientForDoctor(doctorId: string): Promise<any> {
        if (!io) {
            console.error("[DoctorController] Socket.io not initialized yet");
            return;
        }

        try {
            const servingPatient = await this.doctorService.callNextPatientForDoctor(doctorId);
            if (servingPatient.success) {
                console.log("Next patient called successfully, emitting updates...")
                // broadcast the updated FDE queue
                await this.fdeController.broadcastFDEQueueUpdate();

                const doctorUserId = servingPatient?.doctor?.userId;
                const doctorQueue = await this.doctorService.getDoctorQueueState(doctorUserId);
                // broadcast the updated doctor queue
                io.emit(`doctorQueueUpdated-${doctorUserId}`, doctorQueue);

                const dashboardQueue = await this.dashboardService.getDashboardQueueState();
                io.emit("dashboardQueueUpdated", dashboardQueue);

                io.emit("specificPatientCalled", servingPatient)
                console.log("Updates emitted successfully")
            } else {
                console.log("Failed to call next patient")
                io.emit("callPatientError", { message: servingPatient.message })
            }
        } catch (error) {
            console.error("Call next patient error:", error)
            io.emit("callPatientError", { message: "Internal server error" })
        }
    }
    /**
     * Complete consultation
     */
    public async completeConsultation(doctorId: string, patientId: string, prescription: any): Promise<any> {
        if (!io) {
            console.error("[DoctorController] Socket.io not initialized yet");
            return;
        }

        try {
            const { success, message, nurses } = await this.doctorService.completeConsultation(doctorId, patientId, prescription)
            if (success) {
                // broadcast the updated FDE queue
                await this.fdeController.broadcastFDEQueueUpdate();
                const doctorUserId = message?.userId; // doctor userId
                const doctorQueue = await this.doctorService.getDoctorQueueState(doctorUserId)
                const dashboardQueueUpdated = await this.dashboardService.getDashboardQueueState();
                // broadcast the updated doctor queue
                io.emit(`doctorQueueUpdated-${doctorUserId}`, doctorQueue)
                io.emit("liveDashboardDataUpdated", dashboardQueueUpdated)
                
                if (nurses.length > 0) {
                    await Promise.all(
                        nurses.map(async (nurse) => {
                            const nurseQueueState = await this.nurseService.getNurseQueueState(nurse.userId);
                            io.emit(`nurseQueueUpdated-${nurse.userId}`, nurseQueueState);
                        })
                    );
                }
                io.emit("consultationCompleted", "Consultation successfully completed!")
            } else {
                console.log(message)
                io.emit("consultationCompletionError", { error: message })
            }
        } catch (error) {
            console.error("Complete consultation error:", error)
            io.emit("consultationCompletionError", { error: "Internal server error" })
        }
    }
    /**
     * Call specific patient for doctor
     */
    public async callSpecificPatientForDoctor(doctorId: string, doctorPatientId: string): Promise<any> {
        if (!io) {
            console.error("[DoctorController] Socket.io not initialized yet");
            return;
        }

        try {
            const servingPatient = await this.doctorService.callSpecificPatientForDoctor(doctorId, doctorPatientId)
            if (servingPatient) {
                console.log("Specific patient called successfully, emitting updates...")
                // broadcast the updated FDE queue
                await this.fdeController.broadcastFDEQueueUpdate();

                const doctorUserId = servingPatient?.doctor?.userId; // doctor userId
                const doctorQueue = await this.doctorService.getDoctorQueueState(doctorUserId)
                // broadcast the updated doctor queue
                io.emit(`doctorQueueUpdated-${doctorUserId}`, doctorQueue)

                const dashboardQueue = await this.dashboardService.getDashboardQueueState();
                io.emit("dashboardQueueUpdated", dashboardQueue);

                io.emit("specificPatientCalled", servingPatient)
                console.log("Updates emitted successfully")
            } else {
                console.log("Failed to call specific patient")
                io.emit("callSpecificPatientError", {
                    message: "Cannot call patient. Doctor may be busy or patient not found",
                })
            }
        } catch (error) {
            console.error("Call specific patient error:", error)
            io.emit("callSpecificPatientError", { message: "Internal server error" })
        }
    }
    /**
     * Cancel specific patient from doctor
     */
    public async cancelPatientFromDoctor(doctorId: string, doctorPatientId: string): Promise<any> {
        if (!io) {
            console.error("[DoctorController] Socket.io not initialized yet");
            return;
        }

        try {
            const data = await this.doctorService.cancelPatientFromDoctorQueue(doctorId, doctorPatientId)
            if (data.success) {
                console.log("Patient cancelled successfully, emitting updates...")
                // broadcast the updated FDE queue
                await this.fdeController.broadcastFDEQueueUpdate();

                const doctorUserId = data?.doctor?.userId; // doctor userId
                const doctorQueue = await this.doctorService.getDoctorQueueState(doctorUserId)
                // broadcast the updated doctor queue
                io.emit(`doctorQueueUpdated-${doctorUserId}`, doctorQueue)

                const dashboardQueue = await this.dashboardService.getDashboardQueueState();
                io.emit("dashboardQueueUpdated", dashboardQueue);

                if (data?.nurses.length > 0) {
                    await Promise.all(
                        data?.nurses.map(async (nurse) => {
                            const nurseQueueState = await this.nurseService.getNurseQueueState(nurse.userId);
                            io.emit(`nurseQueueUpdated-${nurse.userId}`, nurseQueueState);
                        })
                    );
                }

                io.emit("patientCancelledFromDoctor", { success: true })
                console.log("Updates emitted successfully")
            } else {
                console.log("Failed to cancel patient")
                io.emit("cancelPatientError", { message: "Patient not found in queue" })
            }
        } catch (error) {
            console.error("Cancel patient from doctor error:", error)
            io.emit("cancelPatientError", { message: "Internal server error" })
        }
    }
    /**
     * Doctor break
     */
    public async toggleDoctorBreak(doctorId: string, isOnBreak: boolean): Promise<any> {
        if (!io) {
            console.error("[DoctorController] Socket.io not initialized yet");
            return;
        }

        try {
            const data = await this.doctorService.toggleDoctorBreak(doctorId, isOnBreak)
            if (data.success) {
                // broadcast the updated FDE queue
                await this.fdeController.broadcastFDEQueueUpdate();

                const doctorUserId = data?.doctor?.userId; // doctor userId
                const doctorQueue = await this.doctorService.getDoctorQueueState(doctorUserId)
                io.emit(`doctorQueueUpdated-${doctorUserId}`, doctorQueue)

                const dashboardQueue = await this.dashboardService.getDashboardQueueState();
                io.emit("dashboardQueueUpdated", dashboardQueue);
                
                if (data?.nurses.length > 0) {
                    await Promise.all(
                        data?.nurses.map(async (nurse) => {
                            const nurseQueueState = await this.nurseService.getNurseQueueState(nurse.userId);
                            io.emit(`nurseQueueUpdated-${nurse.userId}`, nurseQueueState);
                        })
                    );
                }

                io.emit("breakToggled", { success: true, isOnBreak })
            } else {
                io.emit("breakToggleError", { message: "Failed to toggle break status" })
            }
        } catch (error) {
            console.error("Toggle doctor break error:", error)
            io.emit("breakToggleError", { message: "Internal server error" })
        }
    }
}
