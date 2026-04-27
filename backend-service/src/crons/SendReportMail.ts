import { DataSource } from "typeorm";
import { LabResultModel } from "../modules/report/models/lab-report.model";
import { LabReportService } from "../modules/report/services/lab-report.service";
import { EmailService } from "../modules/report/services/email.service";
import { OracleDbService } from "../utils/oracle-connection";

export const SendReportMail = async (dataSource: DataSource, labReportService: LabReportService, emailService: EmailService) => {
    const labReportRepository = dataSource.getRepository(LabResultModel);
    let pendingLabResults: LabResultModel[] = [];

    try {
        // Fetch the top 3 rows with status "pending" in descending order of createdAt
        pendingLabResults = await labReportRepository.find({
            where: { status: "pending" },
            order: { createdAt: "ASC" }, // Earlier rows first
            take: 5, // Limit to 3 rows
        });

        if (pendingLabResults.length === 0) {
            console.log("No pending lab results found.");
            return;
        }

        const labResultIds = pendingLabResults.map(labResult => labResult.labResultId);

        // Update the status of fetched rows to "processing"
        for (const labResult of pendingLabResults) {
            labResult.status = "processing";
        }

        // Save updated rows back to the database
        await labReportRepository.save(pendingLabResults);
        const connection = await OracleDbService.getConnection();
        const data = await labReportService.getEmailsAndLabReports(labResultIds, connection);
        await emailService.sendEmail(data);

        for (const labResult of pendingLabResults) {
            labResult.status = "completed";
        }
        await labReportRepository.save(pendingLabResults);

        // console.log("Updated lab results to completed:", pendingLabResults);

        // console.log("Updated lab results to processing:", pendingLabResults);
    } catch (error) {
        if (pendingLabResults) {
            for (const labResult of pendingLabResults) {
                labResult.status = "pending";
            }
            await labReportRepository.save(pendingLabResults);
            console.log("Reverted lab results back to pending due to an error.");
        }
        console.error("Error fetching and updating lab results:", error);
    }
};

// Call the function with your data source
// fetchAndUpdateLabResults(AppDataSource);
