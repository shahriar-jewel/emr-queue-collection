import fs from "fs";
import { Config } from "../../../core/Config";
import { ITokenRepository } from "../interfaces/token.interface";
import { DailyTokenModel, TokenStatus } from "../models/token.model";
import { PatientModel } from "../../patient/models/patient.model";
import { INurseRepository } from "../../nurse/interfaces/nurse.interface";

const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class TokenService {
    private tokenRepository: ITokenRepository;
    private nurseRepository: INurseRepository;

    constructor(tokenRepository: ITokenRepository, nurseRepository: INurseRepository) {
        this.tokenRepository = tokenRepository;
        this.nurseRepository = nurseRepository;
    }

    /**
     * Fetch existing token for patient
     */
    public async getCollectedToken(phbl: string): Promise<DailyTokenModel | null> {
        try {
            return await this.tokenRepository.getCollectedToken(phbl);
        } catch (error) {
            console.error("TokenService.getCollectedToken error:", error);
            throw new Error("Failed to fetch collected token");
        }
    }

    /**
     * Fetch existing token for patient
     */
    public async getActiveTodayTokens(): Promise<DailyTokenModel[] | null> {
        try {
            return await this.tokenRepository.getActiveTodayTokens();
        } catch (error) {
            console.error("TokenService.getActiveTodayTokens error:", error);
            throw new Error("Failed to fetch active tokens");
        }
    }
    /**
     * Fetch checked tokens
     */
    public async getCheckedTokens(): Promise<DailyTokenModel[] | null> {
        try {
            return await this.tokenRepository.getCheckedTokens();
        } catch (error) {
            console.error("TokenService.getCheckedTokens error:", error);
            throw new Error("Failed to fetch checked tokens");
        }
    }
    /**
     * Mark token as checked
     */
    public async markTokenChecked(tokenId: string): Promise<DailyTokenModel | null> {
        try {
            return await this.tokenRepository.markTokenChecked(tokenId);
        } catch (error) {
            console.error("TokenService.markTokenChecked error:", error);
            throw new Error("Failed to mark token as checked");
        }
    }
    /**
     * Fetch waiting patients
     */
    public async fetchWaitingPatients(): Promise<number> {
        try {
            return await this.tokenRepository.fetchWaitingPatients();
        } catch (error) {
            console.error("TokenService.fetchWaitingPatients error:", error);
            throw new Error("Failed to fetch waiting patients");
        }
    }
    /**
     * Fetch today total patients
     */
    public async fetchTodayTotalPatients(): Promise<number> {
        try {
            return await this.tokenRepository.fetchTodayTotalPatients();
        } catch (error) {
            console.error("TokenService.fetchTodayTotalPatients error:", error);
            throw new Error("Failed to fetch total patients");
        }
    }
    /**
     * Generate a new token or reuse existing valid one
     */
    public async handleTokenGeneration(patient: PatientModel): Promise<any> {
        try {
            const phbl = patient.phbl;
            const today = new Date().toISOString().split("T")[0];
            const currentTime = new Date();

            // ✅ Restrict token collection between 20:00–24:00
            const currentHour = currentTime.getHours();
            // if (currentHour >= 20) {
            //     throw new Error("Token collection is not allowed between 8 PM and midnight.");
            // }

            // check if token already exists
            const existingToken = await this.tokenRepository.getCollectedToken(phbl);

            if (existingToken) {
                const appointmentTime = new Date(existingToken.appointmentTime);

                if (currentTime > appointmentTime) {
                    // mark previous as time_over
                    existingToken.status = TokenStatus.TIME_OVER;
                    existingToken.updatedAt = new Date();
                    await this.tokenRepository.save(existingToken);

                    // generate new
                    const { tokenNumber, appointmentTime: newAppointment } =
                        await this.generateDailyToken(patient);

                    return this.formatTokenResponse(patient, tokenNumber, newAppointment, true, "time_over");
                } else {
                    // return existing
                    return this.formatTokenResponse(
                        patient,
                        existingToken.tokenNumber,
                        existingToken.appointmentTime,
                        false
                    );
                }
            }
            // generate first token for today
            const { tokenNumber, appointmentTime } = await this.generateDailyToken(patient);

            return this.formatTokenResponse(patient, tokenNumber, appointmentTime, true);
        } catch (error) {
            console.error("TokenService.handleTokenGeneration error:", error);
            throw new Error(error.message);
        }
    }

    /**
     * ✅ Create new token logic with appointment rules
     */
    public async generateDailyToken(
        patient: PatientModel
    ): Promise<{ tokenNumber: number; appointmentTime: Date }> {
        try {
            const now = new Date();
            const lastToken = await this.tokenRepository.getLastToken();

            let tokenNumber: number;
            let appointmentTime: Date;

            if (!lastToken) {
                // 🕘 First token of the day
                tokenNumber = 1;

                appointmentTime = new Date(now.getTime() + 5 * 60000);
            } else {
                // 🔁 Subsequent tokens — add 5 minutes to the last appointment
                tokenNumber = lastToken.tokenNumber + 1;
                const lastAppointment = new Date(lastToken.appointmentTime);

                // Base appointment time on whichever is later
                appointmentTime =
                    now > lastAppointment
                        ? new Date(now.getTime() + 5 * 60000)
                        : new Date(lastAppointment.getTime() + 5 * 60000);
            }

            // ✅ Create and return new token
            await this.tokenRepository.create(patient, tokenNumber, appointmentTime);
            return { tokenNumber, appointmentTime };
        } catch (error) {
            console.error("TokenService.generateDailyToken error:", error);
            throw new Error(error.message || "Failed to generate daily token");
        }
    }

    private formatTokenResponse(
        patient: PatientModel,
        tokenNumber: number,
        appointmentTime: Date,
        isNewToken: boolean,
        previousTokenStatus?: string
    ) {
        return {
            tokenNumber: tokenNumber.toString().padStart(3, "0"),
            patient,
            appointmentTime: appointmentTime.toLocaleString("en-US", {
                weekday: "short",
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
            }),
            estimatedWaitTime: this.calculateWaitTimeFromAppointment(appointmentTime),
            isNewToken,
            previousTokenStatus: previousTokenStatus || null,
        };
    }

    private calculateWaitTimeFromAppointment(appointmentTime: Date): string {
        const now = new Date();
        const diffMs = appointmentTime.getTime() - now.getTime();
        const diffMinutes = Math.max(0, Math.floor(diffMs / (1000 * 60)));

        if (diffMinutes === 0) return "Now";
        if (diffMinutes < 60) return `${diffMinutes} minutes`;

        const hours = Math.floor(diffMinutes / 60);
        const minutes = diffMinutes % 60;
        return minutes === 0 ? `${hours} hour${hours > 1 ? "s" : ""}` : `${hours}h ${minutes}m`;
    }
    /**
     * Fetch token by phbl
     */
    public async isTokenExists(phbl: string): Promise<boolean> {
        try {
            return await this.tokenRepository.isTokenExists(phbl);
        } catch (error) {
            console.error("TokenService.isTokenExists error:", error);
            throw new Error("Failed to fetch token by phbl");
        }
    }
    /**
     * Fetch active tokens count
     */
    public async countActiveTokens(): Promise<number> {
        try {
            return await this.tokenRepository.countActiveTokens();
        } catch (error) {
            console.error("TokenService.countActiveTokens error:", error);
            throw new Error("Failed to fetch countActiveTokens");
        }
    }
    public async bulkAssignToQueue(tokenIds: string[]): Promise<any> {
        try {
            const nurses = await this.nurseRepository.getAllAvailableNurses()
            // if (nurses.length === 0) {
            //     return {
            //         success: false,
            //         message: 'No available nurses'
            //     }
            // }

            const tokens = await this.tokenRepository.findTokensByIds(tokenIds);
            await this.tokenRepository.bulkAssignToQueue(tokenIds);


            return { success: true, message: tokens, nurses, assignedCount: tokenIds.length };

        } catch (error) {
            console.error("❌ Error in NurseService.bulkAssignToNurses:", error);
            throw new Error("Failed to assign patient to nurse in bulk");
        }
    }
}
