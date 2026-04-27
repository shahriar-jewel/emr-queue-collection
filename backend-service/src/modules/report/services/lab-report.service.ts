import { Config } from "../../../core/Config";
import fs from "fs";
import oracledb from "oracledb";
import { ILabReportRepository } from "../interfaces/lab-report.interface";

const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class LabReportService {
    private labReportRepository: ILabReportRepository;

    constructor(labReportRepository: ILabReportRepository) {
        this.labReportRepository = labReportRepository;
    }
    /**
     * Processes report data with pagination and filtering by MRNO or patient name.
     */
    public async processReportData(
        mrno: string,
        patientName: string,
        serviceCenterName: string,
        isCertified: string,
        page: number,
        limit: number,
        connection: oracledb.Connection
    ): Promise<any> {
        try {
            const offset = (Number(page) - 1) * Number(limit);
            const { conditions, binds } = this.buildConditions(mrno, patientName, isCertified, serviceCenterName);

            const baseQuery = `
                SELECT
                    p.MRNO,
                    p.EMAIL,
                    p.PATIENTNAME,
                    p.MOBILENO,
                    l.LAB_RESULT_ID,
                    l.CREATEDDATETIME,
                    l.CERTIFIED_DATE,
                    lm.LAB_SERVICE_NAME,
                    l.SAMPLEID,
                    l.VISIT_ID,
                    l.SERVICE_CENTER_ID,
                    s.SERVICE_CENTER_NAME,
                    'http://praava.icthealth.com/live/birtreports?_reportFormat=pdf&ReportName=labreportsamplewiseforpatient.rptdesign&__id=parameterPage&__masterpage=true&sampleIds=*'
                        || l.SAMPLEID || '&visitid=' || l.VISIT_ID || '&showLabReportHeader=true&visitstatusid=108&serviceCenterId=*' || l.SERVICE_CENTER_ID ||
                        '&ServerPath=http://praava.icthealth.com/live/fos/?type_=12' AS LAB_REPORT
                FROM PRHLIVE.LABRESULT l
                LEFT JOIN PRHLIVE.PATIENT p ON l.PATIENT_ID = p.PATIENT_ID
                LEFT JOIN PRHLIVE.LABSERVICEMASTER lm ON l.LAB_SERVICE_MASTER_ID = lm.LAB_SERVICE_ID
                LEFT JOIN PRHLIVE.SERVICECENTER s ON l.SERVICE_CENTER_ID = s.SERVICE_CENTER_ID
            `;

            const query = `
                ${baseQuery}
                ${conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : ""}
                ORDER BY l.CREATEDDATETIME DESC
                OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY
            `;

            binds.offset = offset;
            binds.limit = Number(limit);

            const result = await connection.execute(query, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });
            return result.rows;
        } catch (error) {
            console.error("Error in processReportData:", error);
            throw new Error("Failed to process report data");
        }
    }

    /**
     * Counts the total records based on filtering conditions.
     */
    public async countRecords(
        mrno: string,
        patientName: string,
        serviceCenterName: string,
        isCertified: string,
        connection: oracledb.Connection
    ): Promise<any> {
        try {
            const { conditions, binds } = this.buildConditions(mrno, patientName, isCertified, serviceCenterName);

            const countQuery = `
                SELECT COUNT(*) AS totalCount
                FROM PRHLIVE.LABRESULT l
                LEFT JOIN PRHLIVE.PATIENT p ON l.PATIENT_ID = p.PATIENT_ID
                LEFT JOIN PRHLIVE.LABSERVICEMASTER lm ON l.LAB_SERVICE_MASTER_ID = lm.LAB_SERVICE_ID
                LEFT JOIN PRHLIVE.SERVICECENTER s ON l.SERVICE_CENTER_ID = s.SERVICE_CENTER_ID
                ${conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : ""}
            `;

            const countResult = await connection.execute(countQuery, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });

        // Safely access rows and cast to the expected type
        const rows = countResult.rows as { totalCount: number }[] | undefined;

        if (rows && rows.length > 0) {
            return rows[0];
        }

        // Default to 0 if no rows or totalCount is undefined
        return 0;
        } catch (error) {
            console.error("Error in countRecords:", error);
            throw new Error("Failed to count records");
        }
    }

    /**
     * Builds dynamic conditions and binds for the SQL queries.
     */
    private buildConditions(mrno: string, patientName: string, isCertified: string, serviceCenterName: string): { conditions: string[]; binds: { [key: string]: any } } {
        const conditions: string[] = [];
        const binds: { [key: string]: any } = {};

        if (mrno) {
            conditions.push("p.MRNO = :mrno");
            binds.mrno = mrno;
        }

        if (typeof patientName === "string" && patientName.trim()) {
            conditions.push("LOWER(p.PATIENTNAME) LIKE :patientName");
            binds.patientName = `%${patientName.toLowerCase()}%`;
        }

        if (typeof serviceCenterName === "string" && serviceCenterName.trim()) {
            conditions.push("s.SERVICE_CENTER_NAME = :serviceCenterName");
            binds.serviceCenterName = serviceCenterName;
        }

        if(isCertified === '1') {
            conditions.push("l.CERTIFIED_DATE IS NOT NULL");
        } else {
            conditions.push("l.CERTIFIED_DATE IS NULL");
        }

        return { conditions, binds };
    }

    public async getEmailsAndLabReports(
        labResultIds: string[],
        connection: oracledb.Connection
    ): Promise<any> {
        try {
            const query = `
                SELECT
                    p.EMAIL,
                    p.PATIENTNAME,
                    'http://praava.icthealth.com/live/birtreports?_reportFormat=pdf&ReportName=labreportsamplewiseforpatient.rptdesign&__id=parameterPage&__masterpage=true&sampleIds=*'
                        || l.SAMPLEID || '&visitid=' || l.VISIT_ID || '&showLabReportHeader=true&visitstatusid=108&serviceCenterId=*' || l.SERVICE_CENTER_ID ||
                        '&ServerPath=http://praava.icthealth.com/live/fos/?type_=12' AS LAB_REPORT
                FROM PRHLIVE.LABRESULT l
                LEFT JOIN PRHLIVE.PATIENT p ON l.PATIENT_ID = p.PATIENT_ID
                WHERE l.LAB_RESULT_ID IN (${labResultIds.map((_, index) => `:labResultId${index}`).join(", ")})
            `;

            // Create binds dynamically for each lab order ID
            const binds: { [key: string]: any } = {};
            labResultIds.forEach((id, index) => {
                binds[`labResultId${index}`] = id;
            });

            // Execute the query
            const result = await connection.execute(query, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });

            // Return the rows
            return result.rows;
        } catch (error) {
            console.error("Error in sendMail:", error);
            throw new Error("Failed to fetch email and lab report data");
        }
    }

    public async store(
        labResultData: { id: string; email: string; mrno: string; patientName: string; labServiceName: string; }[]
    ): Promise<any> {
        try {
            await this.labReportRepository.storeLabResultData(labResultData);
        } catch (error) {
            throw new Error(error);
        }
    }

    public async fetchEmailSentData(
        page: number,
        limit: number,
    ): Promise<any> {
        try {
            const result = await this.labReportRepository.fetchEmailSentData(page, limit);
            return result;

            console.log("Fetched Data:", result.data);
            console.log("Total Records:", result.total);
            console.log("Current Page:", result.page);
            console.log("Page Size:", result.pageSize);
        } catch (error) {
            console.error("Error in sendMail:", error);
            throw new Error("Failed to fetch email and lab report data");
        }
    }
}
