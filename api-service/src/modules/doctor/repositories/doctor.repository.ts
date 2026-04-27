import { AppDataSource } from "../../../init";
import { PatientModel } from "../../patient/models/patient.model";
import { DailyTokenModel, TokenStatus } from "../../token/models/token.model";
import { DoctorModel } from "../../doctor/models/doctor.model";
import { IDoctorRepository } from "../interfaces/doctor.interface";
import { DoctorPatientModel } from "../models/doctor-patient.model";
import { NurseModel } from "../../nurse/models/nurse.model";
import { NursePatientModel, PatientPriority } from "../../nurse/models/nurse-patient.model";
import { PrescriptionModel } from "../models/prescription.model";
import { DoctorBreakModel } from "../models/doctor-break.model";
import { IsNull } from "typeorm";
import { InvestigationModel } from "../models/investigation.mode";
import { In, Not } from "typeorm";

export class DoctorRepository implements IDoctorRepository {
    private nurseModel = AppDataSource.getRepository(NurseModel);
    private patientModel = AppDataSource.getRepository(PatientModel);
    private tokenModel = AppDataSource.getRepository(DailyTokenModel);
    private nursePatientModel = AppDataSource.getRepository(NursePatientModel);
    private doctorPatientModel = AppDataSource.getRepository(DoctorPatientModel);
    private prescriptionModel = AppDataSource.getRepository(PrescriptionModel);
    private doctorModel = AppDataSource.getRepository(DoctorModel);
    private doctorBreakModel = AppDataSource.getRepository(DoctorBreakModel);
    private investigationModel = AppDataSource.getRepository(InvestigationModel);

    // Create doctor-patient assignment
    public async assignPatientToDoctorRecord(
        nursePatientId: string,
        doctorId: string,
        tokenId: string,
        nurseAdvice: string,
        height: string,
        weight: string
    ): Promise<[boolean, any]> {
        const nursePatient = await this.nursePatientModel.findOne({
            where: { id: nursePatientId },
            relations: ["nurse"]
        });
        const doctor = await this.doctorModel.findOne({ where: { id: doctorId } });
        const token = await this.tokenModel.findOne({ where: { id: tokenId } });

        if (!nursePatient || !doctor || doctor.currentPatients >= doctor.maxPatients) {
            return [false, 'Doctor is currently occupied!']
        }

        if (!nursePatient) {
            console.log("Nurse patient not found for assignment to doctor")
            return [false, 'Nurse patient not found for assignment to doctor']
        }

        // Create doctor-patient assignment with priority from nurse assignment
        const doctorPatient = this.doctorPatientModel.create({
            patientId: nursePatient.patientId,
            doctorId: doctor.id,
            doctor: doctor,
            assignedTime: new Date(),
            tokenId: token.id,
            token,
            // status: DoctorPatientStatus.WAITING,
            nurseNotes: nurseAdvice,
            priority: nursePatient.priority, // Copy priority from nurse assignment
        })
        await this.doctorPatientModel.save(doctorPatient)

        token.status = TokenStatus.IN_DOCTOR_QUEUE;
        await this.tokenModel.save(token);

        // Complete nurse patient record
        // nursePatient.status = NursePatientStatus.COMPLETED
        nursePatient.careEndTime = new Date()
        nursePatient.nurseNotes = nurseAdvice
        await this.nursePatientModel.save(nursePatient)

        // Decrease nurse current patients
        const nurse = nursePatient.nurse
        nurse.currentPatients = Math.max(0, nurse.currentPatients - 1)
        await this.nurseModel.save(nurse)

        // Update doctor current patients
        doctor.currentPatients++
        await this.doctorModel.save(doctor)

        return [true, doctor]
    }
    public async getDoctorQueueState(doctorUserId: string) {

        const doctor = await this.doctorModel.findOne({ where: { userId: doctorUserId } });
        if (!doctor) return null;
        const today = new Date().toLocaleDateString("en-CA");

        const assignedPatients = await this.doctorPatientModel.find({
            relations: ["token", "patient", "doctor"],
            where: {
                doctorId: doctor.id,
                token: {
                    // tokenDate: today,
                    status: TokenStatus.IN_SERVING
                }
            }
        })

        // Get waiting patients in doctor's queue
        const waitingPatients = await this.doctorPatientModel.find({
            relations: ["token", "patient"],
            where: {
                doctorId: doctor.id,
                token: {
                    // tokenDate: today,
                    status: TokenStatus.IN_DOCTOR_QUEUE
                }
            },
            order: { assignedTime: "ASC" },
        })

        // Sort patients by priority (emergency first) then by assigned time
        const sortedWaitingPatients = waitingPatients.sort((a, b) => {
            // Emergency patients first
            if (a.priority === PatientPriority.EMERGENCY && b.priority !== PatientPriority.EMERGENCY) {
                return -1
            }
            if (b.priority === PatientPriority.EMERGENCY && a.priority !== PatientPriority.EMERGENCY) {
                return 1
            }
            // Then urgent patients
            if (a.priority === PatientPriority.URGENT && b.priority === PatientPriority.NORMAL) {
                return -1
            }
            if (b.priority === PatientPriority.URGENT && a.priority === PatientPriority.NORMAL) {
                return 1
            }
            // If same priority, sort by assigned time (earliest first)
            return new Date(a.assignedTime).getTime() - new Date(b.assignedTime).getTime()
        })

        // Get completed consultations for this specific doctor
        const completedConsultations = await this.doctorPatientModel.count({
            relations: ["token"],
            where: {
                doctorId: doctor.id,
                token: {
                    tokenDate: today,
                    status: TokenStatus.COMPLETED
                }
            }
        })

        return {
            assignedPatients: assignedPatients.map((sp) => ({
                patient: sp.patient,
                doctor: sp.doctor,
                token: sp.token,
                startTime: sp.consultationStartTime,
                nurseNotes: sp.nurseNotes,
                priority: sp.priority
            })),
            waitingPatients: sortedWaitingPatients.map((dp) => ({
                id: dp.id,
                token: dp.token,
                patient: {
                    ...dp.patient,
                    priority: dp.priority, // Use priority from DoctorPatient, not Patient
                },
                assignedTime: dp.assignedTime,
                nurseNotes: dp.nurseNotes,
                priority: dp.priority
            })),
            completedCount: completedConsultations,
            doctorInfo: {
                id: doctor.id,
                name: doctor.name,
                specialization: doctor.specialization,
                isAvailable: doctor.isAvailable,
                currentPatients: doctor.currentPatients,
                maxPatients: doctor.maxPatients,
                loginName: doctor.name,
                isOnBreak: doctor.isOnBreak,
                roomNo: doctor.roomNo,
                nameBangla: doctor.nameBangla
            },
        }
    }
    public async callNextPatientForDoctorRecord(doctorId: string): Promise<any> {
        const doctor = await this.doctorModel.findOne({ where: { id: doctorId } });
        if (!doctor) throw new Error("Doctor not found");

        const today = new Date().toLocaleDateString("en-CA");

        // Find if doctor is already serving a patient
        const servingPatient = await this.doctorPatientModel.findOne({
            relations: ["token"],
            where: {
                doctorId,
                token: {
                    // tokenDate: today,
                    status: TokenStatus.IN_SERVING
                }
            },
        });

        if (servingPatient) {
            return { status: false, message: "Doctor is already consulting a patient." };
        }

        // Fetch waiting patients for today
        const waitingPatients = await this.doctorPatientModel.find({
            relations: ["patient", "token"],
            where: {
                doctorId,
                token: {
                    // tokenDate: today,
                    status: TokenStatus.IN_DOCTOR_QUEUE,
                },
            },
            order: { assignedTime: "ASC" },
        });

        if (!waitingPatients.length) {
            return { status: false, message: "No waiting patients in queue." };
        }

        // Sort by priority (emergency > urgent > normal)
        const sortedPatients = waitingPatients.sort((a, b) => {
            if (a.priority === PatientPriority.EMERGENCY && b.priority !== PatientPriority.EMERGENCY) return -1;
            if (b.priority === PatientPriority.EMERGENCY && a.priority !== PatientPriority.EMERGENCY) return 1;
            if (a.priority === PatientPriority.URGENT && b.priority === PatientPriority.NORMAL) return -1;
            if (b.priority === PatientPriority.URGENT && a.priority === PatientPriority.NORMAL) return 1;
            return new Date(a.assignedTime).getTime() - new Date(b.assignedTime).getTime();
        });

        const nextPatient = sortedPatients[0];

        // Update doctor-patient record
        nextPatient.consultationStartTime = new Date();
        await this.doctorPatientModel.save(nextPatient);

        // Update token status
        nextPatient.token.status = TokenStatus.IN_SERVING;
        await this.tokenModel.save(nextPatient.token);

        // Mark doctor as unavailable
        doctor.isAvailable = false;
        await this.doctorModel.save(doctor);

        return {
            status: true,
            patient: nextPatient.patient,
            nurseNotes: nextPatient.nurseNotes,
            token: nextPatient.token,
            doctor: {
                id: doctor.id,
                userId: doctor.userId,
                name: doctor.name,
                specialization: doctor.specialization,
                roomNo: doctor.roomNo,
                nameBangla: doctor.nameBangla
            },
            consultationStartTime: nextPatient.consultationStartTime,
        };
    }
    public async completeConsultationRecord(
        doctorId: string,
        patientId: string,
        prescriptionData: any
    ): Promise<{ success: boolean; message: any, nurses: NurseModel[] }> {
        try {
            const doctor = await this.doctorModel.findOne({ where: { id: doctorId } });
            const nurses = await this.nurseModel.find({});
            if (!doctor) return { success: false, message: "Doctor not found", nurses: [] };

            const today = new Date().toLocaleDateString("en-CA");

            // Find doctor-patient record in consultation
            const doctorPatient = await this.doctorPatientModel.findOne({
                relations: ["token", "patient"],
                where: {
                    doctorId,
                    patientId,
                    token: {
                        // tokenDate: today,
                        status: TokenStatus.IN_SERVING
                    }
                },
            });

            if (!doctorPatient) {
                return { success: false, message: "No active consultation found", nurses: [] };
            }

            // Update consultation details
            doctorPatient.consultationEndTime = new Date();
            // doctorPatient.status = DoctorPatientStatus.COMPLETED;
            await this.doctorPatientModel.save(doctorPatient);

            // Update token status to completed
            doctorPatient.token.status = TokenStatus.COMPLETED;
            await this.tokenModel.save(doctorPatient.token);

            // Save prescription if provided
            if (prescriptionData) {
                // Fetch investigation entities if IDs are provided
                let investigations: any = []
                if (prescriptionData.investigationIds && prescriptionData.investigationIds.length > 0) {
                    // investigations = await this.investigationModel.findByIds(prescriptionData.investigationIds)
                    investigations = await this.investigationModel.find({
                        where: {
                            id: In([...prescriptionData.investigationIds])
                        }
                    });
                }

                const prescription = this.prescriptionModel.create({
                    patientId,
                    doctorId,
                    chiefComplaints: prescriptionData.chiefComplaints || "",
                    pastHistory: prescriptionData.pastHistory || "",
                    examination: prescriptionData.examination || "",
                    investigations: investigations,
                    diagnosis: prescriptionData.diagnosis || "",
                    medications: prescriptionData.medications || "",
                    instructions: prescriptionData.instructions || "",
                    nextVisit: prescriptionData.nextVisit || "",
                    referredTo: prescriptionData.referredTo || "",
                    createdAt: new Date(),
                });

                await this.prescriptionModel.save(prescription);
            }

            // Update doctor availability and reduce patient count
            doctor.isAvailable = true;
            doctor.currentPatients = Math.max(0, doctor.currentPatients - 1);
            await this.doctorModel.save(doctor);

            return { success: true, message: doctor, nurses };
        } catch (error) {
            console.error("❌ Error in DoctorRepository.completeConsultationRecord:", error);
            return { success: false, message: "Database operation failed", nurses: [] };
        }
    }
    public async callSpecificPatientForDoctorRecord(
        doctorId: string,
        doctorPatientId: string
    ): Promise<{
        success: boolean;
        message?: string;
        patient?: any;
        doctor?: any;
        startTime?: Date;
    }> {
        try {
            // Get doctor
            const doctor = await this.doctorModel.findOne({ where: { id: doctorId } });
            if (!doctor) return { success: false, message: "Doctor not found" };
            const today = new Date().toLocaleDateString("en-CA");

            // Check if doctor is already in consultation
            const alreadyServing = await this.doctorPatientModel.findOne({
                relations: ["token"],
                where: {
                    id: doctorPatientId,
                    doctorId,
                    token: {
                        // tokenDate: today,
                        status: TokenStatus.IN_SERVING
                    }
                }
            });
            if (alreadyServing)
                return { success: false, message: "Doctor already in consultation" };

            // Check patient in queue
            const doctorPatient = await this.doctorPatientModel.findOne({
                relations: ["token", "patient"],
                where: {
                    id: doctorPatientId,
                    doctorId,
                    token: {
                        // tokenDate: today,
                        status: TokenStatus.IN_DOCTOR_QUEUE
                    }
                },
            });

            if (!doctorPatient)
                return { success: false, message: "Patient not found in queue" };

            // Update status
            doctorPatient.token.status = TokenStatus.IN_SERVING;
            await this.tokenModel.save(doctorPatient.token);

            doctorPatient.consultationStartTime = new Date();
            await this.doctorPatientModel.save(doctorPatient);

            // Update doctor availability
            doctor.isAvailable = false;
            await this.doctorModel.save(doctor);

            return {
                success: true,
                patient: doctorPatient.patient,
                doctor,
                startTime: doctorPatient.consultationStartTime
            };
        } catch (error) {
            console.error("❌ Error in DoctorRepository.callSpecificPatientForDoctorRecord:", error);
            return { success: false, message: "Database error" };
        }
    }
    public async cancelPatientFromDoctorQueue(
        doctorId: string,
        doctorPatientId: string
    ): Promise<{
        success: boolean;
        doctor?: DoctorModel;
        nurses?: NurseModel[];
    }> {
        try {
            const today = new Date().toLocaleDateString("en-CA");
            const doctorPatient = await this.doctorPatientModel.findOne({
                relations: ["patient", "doctor", "token"],
                where: {
                    id: doctorPatientId,
                    doctorId,
                    token: {
                        // tokenDate: today,
                        status: TokenStatus.IN_DOCTOR_QUEUE
                    }
                },
            })

            if (!doctorPatient) return { success: false }

            // Update token status to cancelled
            doctorPatient.token.status = TokenStatus.CANCELLED
            await this.tokenModel.save(doctorPatient.token)

            doctorPatient.consultationEndTime = new Date()
            await this.doctorPatientModel.save(doctorPatient)

            // Update doctor current patients
            const doctor = await this.doctorModel.findOne({ where: { id: doctorId } })
            const nurses = await this.nurseModel.find({})
            if (doctor) {
                doctor.currentPatients = Math.max(0, doctor.currentPatients - 1)
                await this.doctorModel.save(doctor)
            }

            return { success: true, doctor, nurses }
        } catch (error) {
            console.error("❌ Error in DoctorRepository.cancelPatientFromDoctorQueue:", error);
            return { success: false };
        }
    }
    public async toggleDoctorBreak(doctorId: string, isOnBreak: boolean): Promise<{
        success: boolean;
        doctor?: DoctorModel;
        nurses?: NurseModel[];
    }> {

        const doctor = await this.doctorModel.findOne({ where: { id: doctorId } })
        const nurses = await this.nurseModel.find({})
        if (!doctor) return { success: false }

        // Update doctor break status
        doctor.isOnBreak = isOnBreak
        await this.doctorModel.save(doctor)

        if (isOnBreak) {
            // Start break - create new break record
            const doctorBreak = this.doctorBreakModel.create({
                doctorId: doctorId,
                doctor: doctor,
                breakStartTime: new Date(),
                breakReason: "Break",
            })
            await this.doctorBreakModel.save(doctorBreak)
        } else {
            // End break - update the latest break record
            const latestBreak = await this.doctorBreakModel.findOne({
                where: { doctorId, breakEndTime: IsNull() },
                order: { breakStartTime: "DESC" },
            })

            if (latestBreak) {
                latestBreak.breakEndTime = new Date()
                latestBreak.breakDurationMinutes = Math.floor(
                    (latestBreak.breakEndTime.getTime() - latestBreak.breakStartTime.getTime()) / 60000,
                )
                await this.doctorBreakModel.save(latestBreak)
            }
        }

        return { success: true, doctor, nurses }
    }
}
