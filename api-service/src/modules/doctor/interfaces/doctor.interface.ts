import { DoctorModel } from "../models/doctor.model";

export interface IDoctorRepository {
    /**
     * Create and save a doctor-patient assignment record
     */
    assignPatientToDoctorRecord(
        patientId: string,
        doctorId: string,
        tokenId: string,
        nurseAdvice: string,
        height: string,
        weight: string
    ): Promise<[boolean, any]>;
    /**
     * Get doctor queue state
     */
    getDoctorQueueState(doctorUserId: string): Promise<{
        assignedPatients: any[];
        waitingPatients: any[],
        completedCount: number;
        doctorInfo: any;
    }>;
    /**
     * Call next patient
     */
    callNextPatientForDoctorRecord(doctorId: string): Promise<any>;
    /**
     * Complete consultation
     */
    completeConsultationRecord(doctorId: string, patientId: string, prescription: any): Promise<any>;
    /**
     * Call specific patient for doctor
     */
    callSpecificPatientForDoctorRecord(doctorId: string, doctorPatientId: string): Promise<any>;
    /**
     * Cancel patient from doctor queue
     */
    cancelPatientFromDoctorQueue(doctorId: string, doctorPatientId: string): Promise<any>;
    /**
     * Toggle doctor break
     */
    toggleDoctorBreak(doctorId: string, isOnBreak: boolean): Promise<any>;
}
