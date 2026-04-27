// import { AppDataSource } from "../../../init"; // Import your data source
// import { ILabReportRepository } from "../interfaces/lab-report.interface";
// import { LabResultModel } from "../models/lab-report.model";

// export class LabReportRepository implements ILabReportRepository {
//     private labResultModel = AppDataSource.getRepository(LabResultModel);

//     public async storeLabResultIds(labResultData: string[]): Promise<void> {
//         try {
//             const now = new Date();

//             // Step 1: Update existing records
//             await this.labResultModel
//                 .createQueryBuilder()
//                 .update()
//                 .set({ createdAt: now })
//                 .where("labResultId IN (:...labResultIds)", { labResultIds })
//                 .execute();

//             // Step 2: Insert new records and ignore duplicates
//             const newRecords = labResultIds.map(id => ({
//                 labResultId: id,
//                 status: "pending",
//                 createdAt: now,
//             }));

//             await this.labResultModel
//                 .createQueryBuilder()
//                 .insert()
//                 .values(newRecords)
//                 .orIgnore()
//                 .execute();
//         } catch (error) {
//             console.error("Error storing lab result data:", error);
//             throw error;
//         }
//     }
// }


