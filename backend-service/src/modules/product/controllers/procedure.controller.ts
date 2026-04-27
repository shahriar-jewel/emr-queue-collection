import fs from "fs";
import { Config } from "../../../core/Config";
import { Controller } from "../../../core/Controller";
import { HttpRequest } from "../../../core/Types";
import { HttpResponse } from "../../../core/Types";
import { NextFunc } from "../../../core/Types";
import { CareService } from "../services/care.service";
import { OracleDbService } from "../../../utils/oracle-connection";
import { ImagingService } from "../services/imaging.service";
import { ProcedureService } from "../services/procedure.service";
const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class ProcedureController extends Controller {

    private procedureService: ProcedureService;
    private auth = { private: true, public: false };

    constructor() {
        super();
        this.procedureService = this.getService("ProcedureService");
    }

    public onRegister(): void {
        this.onGet("/procedures", [], this.auth.private, this.index);
        this.onGet("/api/procedures/edit/:productId", [], this.auth.private, this.edit);
        this.onPut("/api/procedures/update/:productId", [], this.auth.private, this.update);
        this.onGet("/api/procedures/services/sync", [], this.auth.public, this.syncServiceFromHIS);
    }

    public index(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        resp.view('procedure/index');
    }

    public async edit(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const productId = req.params.productId;
            const serviceData = await this.procedureService.getByProductId(productId);
            return resp.json(serviceData);
        } catch (error) {
            throw new Error(error.message);
        }
    }

    public async update(req: HttpRequest, resp: HttpResponse, next: NextFunc) {

        try {
            const productId = req.params.productId;
            const { status, isFeatured } = req.body;

            // Fetch existing package data
            const existingPackage = await this.procedureService.getByProductId(productId);
            if (!existingPackage) {
                return resp.json({ status: false, message: "Service not found!" });
            }

            // Update package details
            await this.procedureService.update(productId, {
                status,
                isFeatured,
                updatedBy: req.user.userId,
                updatedAt: new Date(),
            });

            return resp.json({ status: true, message: "Service updated successfully!", data: req.body });

        } catch (error) {
            console.error("❌ Error updating service:", error);
            return resp.status(500).json({ status: false, message: "Failed to update service!" });
        }
    }

    public async syncServiceFromHIS(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const data = await this.procedureService.sync();
            return resp.json({ status: true, message: "Procedure synchronization completed successfully." });
        } catch (error) {
            throw new Error(error.message);
        }
    }
}
