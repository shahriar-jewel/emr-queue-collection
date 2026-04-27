import { AppDataSource } from "../../../init";
import { ITokenRepository } from "../interfaces/token.interface";
import { DailyTokenModel, TokenStatus } from "../models/token.model";
import { In, Not } from "typeorm";

export class TokenRepository implements ITokenRepository {
    private tokenModel = AppDataSource.getRepository(DailyTokenModel);

    /**
     * Check if patient already has a token for today
     */

    public async getCollectedToken(phbl: string): Promise<DailyTokenModel | null> {
        // const today = new Date().toISOString().split("T")[0]
        const today = new Date().toLocaleDateString("en-CA");
        const existingToken = await this.tokenModel.findOne({
            where: {
                phbl,
                tokenDate: today,
                status: TokenStatus.ACTIVE,
            },
            order: { createdAt: "DESC" },
        })
        return existingToken;
    }

    /**
     * Get the last active token for today (not time_over or cancelled)
     */
    public async getLastActiveToken(): Promise<DailyTokenModel | null> {
        // const today = new Date().toISOString().split("T")[0]
        const today = new Date().toLocaleDateString("en-CA");
        const lastToken = await this.tokenModel.findOne({
            where: {
                tokenDate: today,
                status: TokenStatus.ACTIVE,
            },
            order: { tokenNumber: "DESC" },
        })
        return lastToken;
    }

    /**
     * Also check for any tokens (including time_over) to get the correct sequence number
     */
    public async getLastToken(): Promise<DailyTokenModel | null> {
        // const today = new Date().toISOString().split("T")[0]
        const today = new Date().toLocaleDateString("en-CA");
        const lastSequenceToken = await this.tokenModel.findOne({
            where: { tokenDate: today },
            order: { tokenNumber: "DESC" },
        })
        return lastSequenceToken;
    }

    /**
     * store token
     */
    public async create(patient: any, tokenNumber: number, appointmentTime: Date): Promise<DailyTokenModel | null> {
        // const today = new Date().toISOString().split("T")[0]
        // const today = new Date().toLocaleDateString("en-CA");
        const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
        const dailyToken = new DailyTokenModel()
        dailyToken.tokenNumber = tokenNumber
        dailyToken.patientId = patient.id
        dailyToken.phbl = patient.phbl
        dailyToken.appointmentTime = appointmentTime
        dailyToken.tokenDate = today
        dailyToken.status = TokenStatus.ACTIVE

        return await this.tokenModel.save(dailyToken);
    }

    public async save(token: DailyTokenModel): Promise<DailyTokenModel> {
        try {
            return await this.tokenModel.save(token);
        } catch (error) {
            console.error("TokenRepository.save error:", error);
            throw new Error("Failed to save token record");
        }
    }
    public async getActiveTodayTokens(): Promise<DailyTokenModel[]> {
        try {
            const today = new Date().toLocaleDateString("en-CA");

            const activeTokens = await this.tokenModel.find({
                where: {
                    // tokenDate: today,
                    status: TokenStatus.ACTIVE,
                    attendance: false,
                },
                relations: ["patient"],
                order: {
                    tokenNumber: "ASC",
                },
            });

            return activeTokens;
        } catch (error) {
            console.error("TokenRepository.getActiveTodayTokens error:", error);
            throw new Error("Failed to fetch active token records");
        }
    }
    public async getCheckedTokens(): Promise<DailyTokenModel[]> {
        try {
            const today = new Date().toLocaleDateString("en-CA");

            const checkedTokens = await this.tokenModel.find({
                where: {
                    // tokenDate: today,
                    status: TokenStatus.ACTIVE,
                    attendance: true,
                    assignedToQueue: false,
                },
                relations: ["patient"],
                order: {
                    updatedAt: "ASC",
                },
            });

            return checkedTokens;
        } catch (error) {
            console.error("TokenRepository.getCheckedTokens error:", error);
            throw new Error("Failed to fetch checked token records");
        }
    }
    public async markTokenChecked(tokenId: string): Promise<DailyTokenModel> {
        try {
            const today = new Date().toLocaleDateString("en-CA");

            const token = await this.tokenModel.findOne({
                where: {
                    id: tokenId
                }
            });

            token.attendance = true
            token.updatedAt = new Date()
            await this.tokenModel.save(token)

            return token;
        } catch (error) {
            console.error("TokenRepository.markTokenChecked error:", error);
            throw new Error("Failed to mark token as checked");
        }
    }
    public async fetchWaitingPatients(): Promise<number> {
        try {
            const today = new Date().toLocaleDateString("en-CA");

            const waitingPatients = await this.tokenModel.find({
                where: {
                    tokenDate: today,
                    status: TokenStatus.WAITING
                }
            })
            return waitingPatients.length;
        } catch (error) {
            console.error("TokenRepository.fetchWaitingPatients error:", error);
            throw new Error("Failed to fetch waiting patients");
        }
    }
    public async fetchTodayTotalPatients(): Promise<number> {
        try {
            const today = new Date().toLocaleDateString("en-CA");

            const waitingPatients = await this.tokenModel.find({
                where: {
                    tokenDate: today,
                    status: Not(TokenStatus.TIME_OVER)
                }
            })
            return waitingPatients.length;
        } catch (error) {
            console.error("TokenRepository.fetchTodayTotalPatients error:", error);
            throw new Error("Failed to fetch total patients");
        }
    }
    public async isTokenExists(phbl: string): Promise<boolean> {
        try {
            const today = new Date().toLocaleDateString("en-CA");

            const token = await this.tokenModel.find({
                where: {
                    tokenDate: today,
                    phbl,
                    status: In([TokenStatus.WAITING, TokenStatus.IN_CARE, TokenStatus.IN_DOCTOR_QUEUE, TokenStatus.IN_SERVING])
                }
            });

            return token.length > 0 ? true : false;
        } catch (error) {
            console.error("TokenRepository.isTokenExists error:", error);
            throw new Error("Failed to fetch token by phbl");
        }
    }
    public async countActiveTokens(): Promise<number> {
        try {

            const token = await this.tokenModel.count({
                where: {
                    status: TokenStatus.ACTIVE
                }
            });

            return token;
        } catch (error) {
            console.error("TokenRepository.countActiveTokens error:", error);
            throw new Error("Failed to fetch no of tokens");
        }
    }
    public async findTokensByIds(tokenIds: string[]): Promise<DailyTokenModel[]> {
        try {
            const tokens = await this.tokenModel.find({
                where: {
                    id: In([...tokenIds])
                },
                relations: ["patient"]
            });

            return tokens;
        } catch (error) {
            console.error("TokenRepository.findTokensByIds error:", error);
            throw new Error("Failed to find tokens by Ids");
        }
    }
    public async bulkAssignToQueue(tokens: string[]): Promise<boolean> {
        try {
            await this.tokenModel
                .createQueryBuilder()
                .update()
                .set({ assignedToQueue: true })
                .where({ id: In(tokens) })
                .execute();

            return true;
        } catch (error) {
            console.error("bulkAssignToQueue error:", error);
            throw new Error("Failed to update tokens");
        }
    }
    public async getFirstPatientFromQueue(): Promise<DailyTokenModel> {
        try {
            const nextToken = await this.tokenModel.findOne({
                where: {
                    status: TokenStatus.ACTIVE,
                    attendance: true,
                    assignedToQueue: true, // Ensure it's a patient who has checked in and is ready for assignment
                },
                relations: ["patient"],
                order: {
                    updatedAt: "ASC",
                },
            })
            return nextToken;
        } catch (error) {
            console.error("getFirstPatientFromQueue error:", error);
            throw new Error("Failed to get next patient from queue for nurse");
        }
    }
}