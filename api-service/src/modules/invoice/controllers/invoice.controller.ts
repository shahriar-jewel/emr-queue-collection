import fs from "fs";
import { Config } from "../../../core/Config";
import { Controller } from "../../../core/Controller";
import { HttpRequest, HttpResponse, NextFunc } from "../../../core/Types";
import { PatientService } from "../../patient/services/patient.service";
import { FDEController } from "../../fde/controllers/fde.controller";
import { NurseService } from "../../nurse/services/nurse.service";
import axios from 'axios'
import { AppDataSource } from "../../../init";

export class InvoiceController extends Controller {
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
        this.onPost("/invoices", [], this.auth.public, this.create);
        this.onGet("/invoices", [], this.auth.public, this.getAll);
        this.onPatch("/invoices/:invoiceId/collected", [], this.auth.public, this.getCollectedInvestigations);
    }

    /**
     * Create invoice
     */
    public async create(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const { prescriptionId, patientId, items, totalAmount } = req.body

            if (!prescriptionId || !patientId || !items || !totalAmount) {
                return resp.status(400).json({ error: "Missing required fields" })
            }

            const invoiceRepo = AppDataSource.getRepository("InvoiceModel")
            const prescriptionRepo = AppDataSource.getRepository("PrescriptionModel")

            const invoice = invoiceRepo.create({
                prescriptionId,
                patientId,
                items,
                totalAmount,
                status: "pending",
            })

            const savedInvoice = await invoiceRepo.save(invoice)
            await prescriptionRepo.update(prescriptionId, { isInvoiced: true })

            resp.json({ success: true, invoice: savedInvoice })
        } catch (error) {
            console.error("[Invoice API] Error creating invoice:", error)
            resp.status(500).json({ error: "Failed to create invoice" })
        }
    }
    /**
     * Get all invoices
     */
    public async getAll(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const page = Number.parseInt(req.query.page as string) || 1
            const limit = Number.parseInt(req.query.limit as string) || 10
            const patientName = (req.query.patientName as string) || ""
            const dateFrom = (req.query.dateFrom as string) || ""
            const dateTo = (req.query.dateTo as string) || ""

            const invoiceRepo = AppDataSource.getRepository("InvoiceModel")

            const queryBuilder = invoiceRepo
                .createQueryBuilder("invoices")
                .leftJoinAndSelect("invoices.patient", "patients")

            if (patientName) {
                queryBuilder.andWhere("patients.name ILIKE :patientName", { patientName: `%${patientName}%` })
            }

            if (dateFrom) {
                queryBuilder.andWhere("invoices.createdAt >= :dateFrom", {
                    dateFrom: new Date(dateFrom),
                })
            }

            if (dateTo) {
                const endDate = new Date(dateTo)
                endDate.setHours(23, 59, 59, 999)
                queryBuilder.andWhere("invoices.createdAt <= :dateTo", {
                    dateTo: endDate,
                })
            }

            // Get total count
            const totalCount = await queryBuilder.getCount()

            // Apply pagination and get results
            const invoices = await queryBuilder
                .orderBy("invoices.createdAt", "DESC")
                .skip((page - 1) * limit)
                .take(limit)
                .getMany()

            resp.json({
                invoices,
                totalPages: Math.ceil(totalCount / limit),
                currentPage: page,
                totalCount,
            })
        } catch (error) {
            console.error("[Invoice API] Error fetching invoices:", error)
            resp.status(500).json({ error: "Failed to fetch invoices" })
        }
    }
    /**
     * Get collected investigations
     */
    public async getCollectedInvestigations(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const { invoiceId } = req.params
            const { collectedInvestigationIds } = req.body

            if (!Array.isArray(collectedInvestigationIds)) {
                return resp.status(400).json({ error: "collectedInvestigationIds must be an array" })
            }

            const invoiceRepo = AppDataSource.getRepository("InvoiceModel")
            const invoice = await invoiceRepo.findOne({ where: { id: invoiceId } })

            if (!invoice) {
                return resp.status(404).json({ error: "Invoice not found" })
            }

            // Update collected investigations
            invoice.collectedInvestigations = collectedInvestigationIds
            await invoiceRepo.save(invoice)

            resp.json({ success: true, invoice })
        } catch (error) {
            console.error("[Invoice API] Error updating collected investigations:", error)
            resp.status(500).json({ error: "Failed to update collected investigations" })
        }
    }
}
