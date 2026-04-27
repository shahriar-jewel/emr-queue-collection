import { ITokenRepository } from "../../token/interfaces/token.interface";
import { INurseRepository } from "../interfaces/nurse.interface";

export class NurseService {
    private nurseRepository: INurseRepository;
    private tokenRepository: ITokenRepository;

    constructor(nurseRepository: INurseRepository, tokenRepository: ITokenRepository) {
        this.nurseRepository = nurseRepository;
        this.tokenRepository = tokenRepository;
    }

    public async getAll(): Promise<any> {
        try {
            return await this.nurseRepository.getAll();
        } catch (error) {
            console.error("❌ Error in NurseService.getAll:", error);
            throw new Error("Failed to get all nurses");
        }
    }

    // public async bulkAssignToNurses(tokenIds: string[]): Promise<any> {
    //     try {
    //         const nurses = await this.nurseRepository.getAllAvailableNurses();
    //         if (nurses.length === 0) {
    //             return {
    //                 success: false,
    //                 message: 'No available nurses'
    //             }
    //         }

    //         const tokens = await this.tokenRepository.findTokensByIds(tokenIds);
    //         let assignedCount = 0;
    //         let failedCount = 0;
    //         let nurseIndex = 0;

    //         for (const token of tokens) {
    //             const nurses = await this.nurseRepository.getAllAvailableNurses();
    //             let assigned = false

    //             // Try to assign to nurses in order, starting from least loaded
    //             for (let i = 0; i < nurses.length; i++) {
    //                 const nurse = nurses[nurseIndex % nurses.length]

    //                 if (nurse.currentPatients < nurse.maxPatients) {

    //                     if (token.patient) {
    //                         // Check if already assigned
    //                         const existingAssignment = await this.nurseRepository.isAlreadyAssignedToNurse(token.id);

    //                         if (!existingAssignment) {
    //                             // Create nurse-patient assignment
    //                             const nursePatient = await this.nurseRepository.assignPatientToNurseRecord(token?.patient?.id, nurse?.id, token?.id);
    //                             assignedCount++
    //                             assigned = true
    //                             nurseIndex++
    //                             break
    //                         }
    //                     }
    //                 }

    //                 nurseIndex++
    //             }

    //             if (!assigned) {
    //                 failedCount++
    //             }
    //         }

    //         return { success: true, message: tokens, nurses, assignedCount, failedCount };

    //     } catch (error) {
    //         console.error("❌ Error in NurseService.bulkAssignToNurses:", error);
    //         throw new Error("Failed to assign patient to nurse in bulk");
    //     }
    // }

    public async assignPatientToNurse(userId: string): Promise<any> {
        try {
            // Get the first patient from queue where attendance=true and assignedToQueue=true
            // Sorted by updatedAt ASC
            const nextToken = await this.tokenRepository.getFirstPatientFromQueue();
            if (!nextToken) {
                return { success: false, message: "No patients in queue" }
            }

            const nurse = await this.nurseRepository.findNurseByUserId(userId);
            if (!nurse || nurse.currentPatients >= nurse.maxPatients) {
                return { success: false, message: "Nurse at maximum capacity or nurse not found" }
            }

            if (!nextToken.patient) {
                return { success: false, message: "Patient not found" }
            }

            // Check if patient is already assigned
            const existingAssignment = await this.nurseRepository.findActiveAssignment(nextToken?.patient?.id);
            if (existingAssignment) {
                return { success: false, message: "Patient already assigned to a nurse." }
            }

            const nurseData = await this.nurseRepository.assignPatientToNurseRecord(nextToken, nurse);
            return { success: true, message: nurseData }
        } catch (error) {
            console.error("❌ Error in NurseService.assignPatientToNurse:", error);
            throw new Error("Failed to assign patient to nurse");
        }
    }
    public async getNurseQueueState(userId: string) {
        return await this.nurseRepository.getNurseQueueState(userId);
    }
    public async startPatientCare(nursePatientId: string, userId: string) {
        return await this.nurseRepository.startPatientCare(nursePatientId, userId);
    }
    public async markPatientAsEmergency(nursePatientId: string) {
        return await this.nurseRepository.markPatientAsEmergency(nursePatientId);
    }
    public async cancelPatientFromNurse(nursePatientId: string, nurseId: string, cancelReason:string) {
        return await this.nurseRepository.cancelPatientFromNurse(nursePatientId, nurseId, cancelReason);
    }
}
