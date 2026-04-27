import { OracleDbService } from "../../../utils/oracle-connection";
import { Controller } from "../../../core/Controller";
import { NextFunc, HttpRequest, HttpResponse } from "../../../core/Types";
import { LabReportService } from "../services/lab-report.service";
import oracledb from 'oracledb';
import { EmailService } from "../services/email.service";

export class LabReportController extends Controller {

    private labReportService: LabReportService;
    private emailService: EmailService;
    private auth = { private: true, public: false };

    constructor() {
        super();
        this.labReportService = this.getService("LabReportService");
        this.emailService = this.getService("EmailService");
    }

    public onRegister(): void {
        this.onGet("/reports/certified/page", [], this.auth.private, this.viewCertifiedReportsPage);
        this.onGet("/reports/uncertified/page", [], this.auth.private, this.viewUncertifiedReportsPage);
        this.onGet("/reports/data", [], this.auth.private, this.fetchReportData);
        this.onPost("/reports/certified/get-lab-result-ids", [], this.auth.private, this.storeLabResultIds);
        this.onGet("/reports/email-sent/page", [], this.auth.private, this.viewEmailSentReportPage);
        this.onGet("/reports/email-sent/data", [], this.auth.private, this.viewEmailSentData);
    }

    public async viewCertifiedReportsPage(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        return resp.view('report/certified');
    }

    public async viewUncertifiedReportsPage(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        return resp.view('report/uncertified');
    }

    public async viewEmailSentReportPage(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        return resp.view('report/email-sent');
    }

    public async fetchReportData(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        const { mrno, patientName, serviceCenterName, certified, dateRange, page = 1, limit = 10 } = req.query;
        console.log(dateRange);
        const mrnoStr = typeof mrno === "string" && mrno.trim() !== ""
        ? `PHBL${mrno.replace(/PHBL/i, "").padStart(10, "0")}`.toUpperCase()
        : undefined;
        const patientNameStr = typeof patientName === "string" ? patientName : undefined;
        const isCertified = typeof certified === "string" ? certified : undefined;
        const serviceCenterNameStr = typeof serviceCenterName === "string" ? serviceCenterName : undefined;
        const pageNum = Number(page);
        const limitNum = Number(limit);

        try {
            const connection = await OracleDbService.getConnection();
            const rowCount = await this.labReportService.countRecords(mrnoStr, patientNameStr, serviceCenterNameStr, isCertified, connection);
            const result = await this.labReportService.processReportData(mrnoStr, patientNameStr, serviceCenterNameStr, isCertified, pageNum, limitNum, connection);
            await connection.close();

            if (!result || result.length === 0) {
                return resp.status(404).json({ message: "No data found" });
            }

            return resp.json({
                page: pageNum,
                limit: limitNum,
                totalRecords: rowCount,
                data: result,
            });
        } catch (error) {
            console.log(error);
            return resp.status(500).json({ message: "An error occurred while fetching data" });
        }
    }

    public async viewEmailSentData(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        const { page = 1, limit = 20 } = req.query;
        const pageNum = Number(page);
        const limitNum = Number(limit);

        try {
            const result = await this.labReportService.fetchEmailSentData(pageNum, limitNum);

            console.log(result);

            if (!result || result.length === 0) {
                return resp.status(404).json({ message: "No data found" });
            }

            return resp.json({
                page: pageNum,
                limit: limitNum,
                totalRecords: result.total,
                data: result.data,
            });
        } catch (error) {
            console.log(error);
            return resp.status(500).json({ message: "An error occurred while fetching data" });
        }
    }

    // public async storeLabReportIds(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
    //     const labResultIds = req.body;
    //     try {
    //         const connection = await OracleDbService.getConnection();
    //         const data = await this.labReportService.getEmailsAndLabReports(labResultIds, connection);
    //         await this.emailService.sendEmail(data);
    //         return resp.json(data);
    //     } catch (error) {
    //         console.log(error);
    //     }
    // }

    public async storeLabResultIds(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        const labResultData = req.body;

        try {
            await this.labReportService.store(labResultData);
            return resp.json('oo');
        } catch (error) {
            console.log(error);
        }
    }
}
