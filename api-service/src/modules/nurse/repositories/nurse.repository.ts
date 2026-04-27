import { AppDataSource } from "../../../init";
import { INurseRepository } from "../interfaces/nurse.interface";
import { NurseModel } from "../models/nurse.model";
import { NursePatientModel, PatientPriority } from "../models/nurse-patient.model";
import { PatientModel } from "../../patient/models/patient.model";
import { DailyTokenModel, TokenStatus } from "../../token/models/token.model";
import { In } from "typeorm";
import { DoctorModel } from "../../doctor/models/doctor.model";

export enum NursePatientStatus {
    WAITING = "waiting",
    IN_CARE = "in_care",
    READY_FOR_DOCTOR = "ready_for_doctor",
    COMPLETED = "completed",
}

export class NurseRepository implements INurseRepository {
    private nurseModel = AppDataSource.getRepository(NurseModel);
    private patientModel = AppDataSource.getRepository(PatientModel);
    private tokenModel = AppDataSource.getRepository(DailyTokenModel);
    private nursePatientModel = AppDataSource.getRepository(NursePatientModel);

    private doctorModel = AppDataSource.getRepository(DoctorModel);

    // ✅ Get all nurses
    public async getAll(): Promise<any> {
        try {
            const nurses = await this.nurseModel.find({
                where: {
                    isAvailable: true
                },
                relations: ["user"]
            });

            return {
                nurses: nurses.map((n) => ({
                    id: n.id,
                    userId: n.userId,
                    name: n.name,
                    specialization: n.specialization,
                    isAvailable: n.isAvailable,
                    currentPatients: n.currentPatients,
                    maxPatients: n.maxPatients,
                    loginName: n.user?.username || "Unknown",
                }))
            }
        } catch (error) {
            console.error("❌ Error fetching nurse list:", error);
            throw error;
        }
    }

    // ✅ Get all available nurses
    public async getAllAvailableNurses(): Promise<any> {
        try {
            const nurses = await this.nurseModel.find({
                where: {
                    isAvailable: true
                },
                order: {
                    currentPatients: 'ASC'
                },
                relations: ["user"]
            });

            return nurses;
        } catch (error) {
            console.error("❌ Error fetching available nurse list:", error);
            throw error;
        }
    }

    // ✅ Find nurse by nurseId
    public async findNurseByUserId(userId: string): Promise<NurseModel | null> {
        return await this.nurseModel.findOne({ where: { userId: userId } });
    }

    // ✅ Find patient by ID
    public async findPatientById(patientId: string): Promise<PatientModel | null> {
        return await this.patientModel.findOne({ where: { id: patientId } });
    }

    // ✅ Check if patient already assigned to a nurse
    public async findActiveAssignment(patientId: string): Promise<NursePatientModel | null> {
        const today = new Date().toLocaleDateString("en-CA");
        return await this.nursePatientModel.findOne({
            relations: ['token'],
            where: {
                patientId,
                token: {
                    tokenDate: today,
                    status: In([TokenStatus.WAITING, TokenStatus.IN_CARE, TokenStatus.IN_DOCTOR_QUEUE, TokenStatus.IN_SERVING]),
                }
            },
        });
    }

    // ✅ Create nurse-patient assignment
    public async assignPatientToNurseRecord(
        token: DailyTokenModel,
        nurse: NurseModel,
    ): Promise<NurseModel> {

        const nursePatient = this.nursePatientModel.create({
            patientId: token?.patient.id,
            patient: token.patient,
            nurseId: nurse.id,
            nurse,
            tokenId: token.id,
            token,
            assignedTime: new Date()
        });

        await this.nursePatientModel.save(nursePatient);

        // Update nurse patient count
        nurse.currentPatients++;
        await this.nurseModel.save(nurse);

        token.status = TokenStatus.WAITING;
        token.assignedToQueue = false;
        await this.tokenModel.save(token);

        return nurse;
    }
    public async getNurseQueueState(userId: string) {

        // 1️⃣ Find nurse by userId
        const nurse = await this.nurseModel.findOne({
            where: { userId },
        });

        if (!nurse) {
            throw new Error(`No nurse found for userId: ${userId}`);
        }

        const nurseId = nurse.id;
        const today = new Date().toLocaleDateString("en-CA");
        const nursePatients = await this.nursePatientModel.find({
            relations: ["patient", "nurse", "nurse.user", "token"],
            where: {
                nurseId,
                token: {
                    // tokenDate: today,
                    status: In([TokenStatus.WAITING, TokenStatus.IN_CARE])
                }
            },
            order: {
                assignedTime: "ASC"
            },
        });

        const availableDoctors = await this.doctorModel.find({
            relations: ["user"],
        });

        const completedCount = await this.tokenModel.count({
            where: { status: TokenStatus.COMPLETED },
        });

        const totalPatients = await this.patientModel.count();

        return {
            assignedPatients: nursePatients.map((np) => ({
                id: np.id,
                patient: {
                    ...np.patient,
                    priority: np.priority,
                },
                assignedTime: np.assignedTime,
                token: np.token,
                nurse: np.nurse,
                priority: np.priority
            })),
            completedCount,
            totalPatients,
            availableDoctors: availableDoctors.map((d) => ({
                id: d.id,
                name: d.name,
                userId: d.userId,
                specialization: d.specialization,
                isAvailable: d.isAvailable,
                currentPatients: d.currentPatients,
                maxPatients: d.maxPatients,
                isOnBreak: d.isOnBreak,
            })),
        };
    }

    // ✅ Start patient care
    public async startPatientCare(nursePatientId: string, userId: string): Promise<boolean> {
        try {
            // 1️⃣ Find the nursePatient with related token & nurse
            const nursePatient = await this.nursePatientModel.findOne({
                where: { id: nursePatientId },
                relations: ["token"],
            });

            if (!nursePatient) {
                console.log("❌ Nurse-patient record not found");
                return false;
            }

            // 2️⃣ Check if token status is WAITING
            if (nursePatient.token.status !== TokenStatus.WAITING) {
                console.log("⚠️ Token not in waiting state");
                return false;
            }

            // 3️⃣ Update token status → IN_CARE
            nursePatient.token.status = TokenStatus.IN_CARE;
            await this.tokenModel.save(nursePatient.token);

            // 4️⃣ Update nursePatient record (optional status field, care start time)
            nursePatient.careStartTime = new Date();
            await this.nursePatientModel.save(nursePatient);

            console.log(`✅ Patient care started by nurse (userId: ${userId}) for nursePatientId: ${nursePatientId}`);
            return true;
        } catch (error) {
            console.error("❌ Error starting patient care:", error);
            throw error;
        }
    }
    public async markPatientAsEmergency(nursePatientId: string): Promise<boolean> {
        // Update nurse patient priority
        const nursePatient = await this.nursePatientModel.findOne({
            where: {
                id: nursePatientId
            },
        })

        if (nursePatient) {
            nursePatient.priority = PatientPriority.EMERGENCY
            await this.nursePatientModel.save(nursePatient)
        }

        return true
    }
    // Check using tokenId if patient already assigned to a nurse
    public async isAlreadyAssignedToNurse(tokenId: string): Promise<boolean> {
        const record = await this.nursePatientModel.findOne({
            where: {
                tokenId,
                token: {
                    status: In([
                        TokenStatus.WAITING,
                        TokenStatus.IN_CARE,
                        TokenStatus.IN_DOCTOR_QUEUE,
                        TokenStatus.IN_SERVING,
                    ]),
                },
            },
            relations: ['token'],
            select: ['id'],
        });

        return !!record;
    }
    public async cancelPatientFromNurse(nursePatientId: string, nurseId: string, cancelReason: string): Promise<boolean> {

        const nursePatient = await this.nursePatientModel.findOne({
            where: { id: nursePatientId },
            relations: ["patient", "nurse", "token"],
        })

        if (!nursePatient) return false

        nursePatient.careEndTime = new Date()
        await this.nursePatientModel.save(nursePatient)

        nursePatient.nurse.currentPatients = Math.max(0, nursePatient.nurse.currentPatients - 1)
        await this.nurseModel.save(nursePatient.nurse)

        nursePatient.token.status = TokenStatus.CANCELLED;
        nursePatient.token.cancelReason = cancelReason;
        await this.tokenModel.save(nursePatient.token);

        return true
    }
}
