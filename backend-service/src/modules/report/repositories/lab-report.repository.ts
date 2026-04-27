import { AppDataSource } from "../../../init"; // Import your data source
import { ILabReportRepository } from "../interfaces/lab-report.interface";
import { LabResultModel } from "../models/lab-report.model";

export class LabReportRepository implements ILabReportRepository {
    private labResultModel = AppDataSource.getRepository(LabResultModel);

    public async storeLabResultData(labResultData: {
        id: string;
        email: string;
        mrno: string;
        patientName: string;
        labServiceName: string;
    }[]): Promise<void> {
        try {
            const now = new Date();

            // Step 1: Update existing records
            const labResultIds = labResultData.map(data => data.id);
            await this.labResultModel
                .createQueryBuilder()
                .update()
                .set({ createdAt: now })
                .where("labResultId IN (:...labResultIds)", { labResultIds })
                .execute();

            // Step 2: Insert new records and ignore duplicates
            const newRecords = labResultData.map(data => ({
                labResultId: data.id,
                email: data.email,
                mrno: data.mrno,
                patientName: data.patientName,
                labServiceName: data.labServiceName,
                status: "pending",
                createdAt: now,
            }));

            await this.labResultModel
                .createQueryBuilder()
                .insert()
                .values(newRecords)
                .orIgnore()
                .execute();
        } catch (error) {
            console.error("Error storing lab result data:", error);
            throw error;
        }
    }

    public async fetchEmailSentData(
        page: number = 1,
        pageSize: number = 10
    ): Promise<{
        data: LabResultModel[];
        total: number;
        page: number;
        pageSize: number;
    }> {
        try {
            const [data, total] = await this.labResultModel
                .createQueryBuilder("labResult")
                .skip((page - 1) * pageSize)
                .take(pageSize)
                .getManyAndCount();

            return {
                data,
                total,
                page,
                pageSize,
            };
        } catch (error) {
            console.error("Error fetching email sent data:", error);
            throw error;
        }
    }
}
