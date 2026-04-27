import { NurseModel } from "../../nurse/models/nurse.model";
import { IDoctorRepository } from "../interfaces/doctor.interface";
import { DoctorModel } from "../models/doctor.model";

export class DoctorService {
    private doctorRepository: IDoctorRepository;

    constructor(doctorRepository: IDoctorRepository) {
        this.doctorRepository = doctorRepository;
    }

    public async assignPatientToDoctor(
        nursePatientId: string,
        doctorId: string,
        tokenId: string,
        nurseAdvice: string,
        height: string,
        weight: string
    ): Promise<any> {
        try {
            return await this.doctorRepository.assignPatientToDoctorRecord(nursePatientId, doctorId, tokenId, nurseAdvice, height, weight);
        } catch (error) {
            console.error("❌ Error in DoctorService.assignPatientToDoctor:", error);
            throw new Error("Failed to assign patient to doctor");
        }
    }
    public async getDoctorQueueState(doctorUserId: string) {
        return await this.doctorRepository.getDoctorQueueState(doctorUserId);
    }
    public async callNextPatientForDoctor(doctorId: string): Promise<any> {
        try {
            const result = await this.doctorRepository.callNextPatientForDoctorRecord(doctorId);

            if (!result.status) {
                return { success: false, message: result.message };
            }

            return {
                success: true,
                patient: result.patient,
                doctor: result.doctor,
                token: result.token,
                startTime: result.consultationStartTime,
            };
        } catch (error) {
            console.error("❌ Error in DoctorService.callNextPatientForDoctor:", error);
            throw new Error("Failed to call next patient for doctor");
        }
    }
    // complete consultation (business logic only)
    public async completeConsultation(
        doctorId: string,
        patientId: string,
        prescriptionData: any
    ): Promise<{ success: boolean; message: any, nurses: NurseModel[] }> {
        try {
            return await this.doctorRepository.completeConsultationRecord(
                doctorId,
                patientId,
                prescriptionData
            );
        } catch (error) {
            console.error("❌ Error in DoctorService.completeConsultation:", error);
            throw new Error("Failed to complete consultation");
        }
    }
    public async callSpecificPatientForDoctor(
        doctorId: string,
        doctorPatientId: string
    ) {
        try {
            const result = await this.doctorRepository.callSpecificPatientForDoctorRecord(
                doctorId,
                doctorPatientId
            );

            if (!result.success) {
                return { success: false, message: result.message };
            }

            return {
                success: true,
                patient: result.patient,
                doctor: result.doctor,
                startTime: result.startTime
            };
        } catch (error) {
            console.error("❌ Error in DoctorService.callSpecificPatientForDoctor:", error);
            throw new Error("Failed to call specific patient");
        }
    }
    public async cancelPatientFromDoctorQueue(doctorId: string, doctorPatientId: string): Promise<{
        success: boolean;
        doctor?: DoctorModel;
        nurses?: NurseModel[];
    }> {

        try {
            return await this.doctorRepository.cancelPatientFromDoctorQueue(
                doctorId,
                doctorPatientId
            );

        } catch (error) {
            console.error("❌ Error in DoctorService.cancelPatientFromDoctorQueue:", error);
            throw new Error("Failed to cancel patient from doctor queue");
        }
    }
    public async toggleDoctorBreak(doctorId: string, isOnBreak: boolean): Promise<{
        success: boolean;
        doctor?: DoctorModel;
        nurses?: NurseModel[];
    }> {

        try {
            return await this.doctorRepository.toggleDoctorBreak(
                doctorId,
                isOnBreak
            );

        } catch (error) {
            console.error("❌ Error in DoctorService.toggleDoctorBreak:", error);
            throw new Error("Failed to toggle doctor break");
        }
    }
}
