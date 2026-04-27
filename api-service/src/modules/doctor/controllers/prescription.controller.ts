import fs from "fs";
import { Config } from "../../../core/Config";
import { Controller } from "../../../core/Controller";
import { HttpRequest, HttpResponse, NextFunc } from "../../../core/Types";
import { PatientService } from "../../patient/services/patient.service";
import { FDEController } from "../../fde/controllers/fde.controller";
import { NurseService } from "../../nurse/services/nurse.service";
import axios from 'axios'
import { AppDataSource } from "../../../init";
import { PrescriptionModel } from "../models/prescription.model";
import { InvestigationModel } from "../models/investigation.mode";

const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class PrescriptionController extends Controller {
    private auth = { private: true, public: false };
    private patientService: PatientService;
    private nurseService: NurseService;
    private fdeController: FDEController;

    constructor() {
        super();
        this.patientService = this.getService("PatientService");
        this.nurseService = this.getService("NurseService");
        this.fdeController = new FDEController();
    }

    public onRegister(): void {
        this.onGet("/prescriptions", [], this.auth.public, this.getAll);
        this.onGet("/investigations", [], this.auth.public, this.getInvestigations);
    }

    /**
     * Get all prescriptions and search using doctor name , patient name
     */
    public async getAll(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const page = Number.parseInt(req.query.page as string) || 1
            const limit = Number.parseInt(req.query.limit as string) || 10
            // const search = (req.query.search as string) || ""
            const patientName = (req.query.patientName as string) || ""
            const doctorName = (req.query.doctorName as string) || ""
            const dateFrom = (req.query.dateFrom as string) || ""
            const dateTo = (req.query.dateTo as string) || ""
            const skip = (page - 1) * limit

            const prescriptionRepo = AppDataSource.getRepository(PrescriptionModel)

            // Build query with search
            const queryBuilder = prescriptionRepo
                .createQueryBuilder("prescriptions")
                .leftJoinAndSelect("prescriptions.patient", "patients")
                .leftJoinAndSelect("prescriptions.doctor", "doctors")
                .leftJoinAndSelect("doctors.user", "doctorUser")
                .leftJoinAndSelect("prescriptions.investigations", "investigations")
                .orderBy("prescriptions.createdAt", "DESC")

            if (patientName) {
                queryBuilder.andWhere("patients.name ILIKE :patientName", { patientName: `%${patientName}%` })
            }

            if (doctorName) {
                queryBuilder.andWhere("doctorUser.name ILIKE :doctorName", { doctorName: `%${doctorName}%` })
            }

            if (dateFrom) {
                queryBuilder.andWhere("prescriptions.createdAt >= :dateFrom", { dateFrom: new Date(dateFrom) })
            }
            if (dateTo) {
                const endDate = new Date(dateTo)
                endDate.setHours(23, 59, 59, 999)
                queryBuilder.andWhere("prescriptions.createdAt <= :dateTo", { dateTo: endDate })
            }

            // Get total count
            const totalCount = await queryBuilder.getCount()

            // Get paginated results
            const prescriptions = await queryBuilder.skip(skip).take(limit).getMany()

            // Format the response
            const formattedPrescriptions = prescriptions.map((p) => ({
                id: p.id,
                patientId: p.patientId,
                patientName: p.patient?.name || "Unknown",
                doctorId: p.doctorId,
                doctorName: p.doctor?.user?.name || "Unknown",
                diagnosis: p.diagnosis || "",
                medications: p.medications || "",
                instructions: p.instructions || "",
                nextVisit: p.nextVisit || "",
                investigation: p.investigations?.map((inv) => inv.name).join(", ") || "", 
                investigations: p.investigations,
                chiefComplaints: p.chiefComplaints || "",
                pastHistory: p.pastHistory || "",
                isInvoiced: p.isInvoiced,
                examination: p.examination || "",
                referredTo: p.referredTo || "",
                createdAt: p.createdAt,
            }))

            resp.json({
                prescriptions: formattedPrescriptions,
                totalCount,
                totalPages: Math.ceil(totalCount / limit),
                currentPage: page,
            })
        } catch (error) {
            console.error("[Prescription API] Error fetching prescriptions:", error)
            resp.status(500).json({ error: "Failed to fetch prescriptions" })
        }
    }

    /**
     * Get all active investigations
     */
    public async getInvestigations(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const investigationRepo = AppDataSource.getRepository(InvestigationModel)

            const investigations = await investigationRepo.find({
                where: { isActive: true },
                order: { name: "ASC" },
            })

            resp.json({
                success: true,
                investigations,
            })
        } catch (error) {
            console.error("Error fetching investigations:", error)
            resp.status(500).json({
                success: false,
                error: "Failed to fetch investigations",
            })
        }
    }
}
