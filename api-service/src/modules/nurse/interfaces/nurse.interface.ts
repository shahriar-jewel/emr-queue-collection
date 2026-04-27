import { NurseModel } from "../models/nurse.model";
import { PatientModel } from "../../patient/models/patient.model";
import { NursePatientModel } from "../models/nurse-patient.model";
import { DailyTokenModel } from "../../token/models/token.model";

export interface INurseRepository {
    /**
     * Fetch all nurses with related user info
     */
    getAll(): Promise<NurseModel[]>;

    /**
     * Fetch all available nurses based on currentLoads
     */
    getAllAvailableNurses(): Promise<NurseModel[]>;

    /**
     * Find a specific nurse by userId
     */
    findNurseByUserId(userId: string): Promise<NurseModel | null>;

    /**
     * Find a specific patient by ID
     */
    findPatientById(patientId: string): Promise<PatientModel | null>;

    /**
     * Find if a patient already has an active nurse assignment
     */
    findActiveAssignment(patientId: string): Promise<NursePatientModel | null>;

    /**
     * Create and save a nurse-patient assignment record
     */
    assignPatientToNurseRecord(
        token: DailyTokenModel,
        nurse: NurseModel
    ): Promise<NurseModel>;

    /**
     * Get nurse queue state
     */
    getNurseQueueState(userId: string): Promise<{
    assignedPatients: any[];
    completedCount: number;
    totalPatients: number;
    availableDoctors: any[];
  }>;
    /**
     * Start patient care
     */
    startPatientCare(nursePatientId: string, userId: string): Promise<boolean>;
    /**
     * Mark patient as emergency
     */
    markPatientAsEmergency(nursePatientId: string): Promise<boolean>;
    /**
     * Check if already assigned to nurse
     */
    isAlreadyAssignedToNurse(tokenId: string): Promise<boolean>;
    /**
     * cancel patient from nurse
     */
    cancelPatientFromNurse(nursePatientId: string, nurseId: string, cancelReason: string): Promise<boolean>;
}
