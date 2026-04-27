import { DailyTokenModel } from "../models/token.model";

export interface ITokenRepository {    
    getCollectedToken(phbl: string): Promise<DailyTokenModel | null>;
    getLastActiveToken(): Promise<DailyTokenModel | null>;
    getLastToken(): Promise<DailyTokenModel | null>;
    getActiveTodayTokens(): Promise<DailyTokenModel[] | null>;
    getCheckedTokens(): Promise<DailyTokenModel[] | null>;
    markTokenChecked(tokenId: string): Promise<DailyTokenModel | null>;
    fetchWaitingPatients(): Promise<number>;
    fetchTodayTotalPatients(): Promise<number>;
    create(patientData: any, tokenNumber: number, appointmentTime: Date): Promise<DailyTokenModel>
    save(tokenData: DailyTokenModel): Promise<DailyTokenModel>
    isTokenExists(phbl: string): Promise<boolean>
    countActiveTokens(): Promise<number>
    findTokensByIds(tokenIds: string[]): Promise<DailyTokenModel[] | null>;
    bulkAssignToQueue(tokens: string[]): Promise<boolean>
    getFirstPatientFromQueue(): Promise<DailyTokenModel>
}
