import fs from "fs";
import { Config } from "../../../core/Config";
import { Controller } from "../../../core/Controller";
import { HttpRequest } from "../../../core/Types";
import { HttpResponse } from "../../../core/Types";
import { NextFunc } from "../../../core/Types";
import { CareService } from "../services/care.service";
import { OracleDbService } from "../../../../src/utils/oracle-connection";
import { validationMiddleware } from "../../../validators/form.validation";
import { ProductDto } from "../dtos/product.dto";
const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class CareController extends Controller {

    private careService: CareService;
    private auth = { private: true, public: false };

    constructor() {
        super();
        this.careService = this.getService("CareService");
    }

    public onRegister(): void {
        this.onGet("/lab/services", [], this.auth.private, this.index);
        this.onGet("/api/services/edit/:productId", [], this.auth.private, this.edit);
        this.onPut("/api/services/update/:productId", [], this.auth.private, this.update);
        this.onGet("/api/lab/services/sync", [], this.auth.private, this.syncServiceFromHIS);
    }

    public index(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        resp.view('lab-service/index');
    }

    public async edit(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const productId = req.params.productId;
            const serviceData = await this.careService.getByProductId(productId);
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
            const existingPackage = await this.careService.getByProductId(productId);
            if (!existingPackage) {
                return resp.json({ status: false, message: "Service not found!" });
            }

            // Update package details
            await this.careService.update(productId, {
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
            const data = await this.careService.sync();
            return resp.json({ status: true, message: "Lab Service synchronization completed successfully." });
        } catch (error) {
            throw new Error(error.message);
        }
    }
}
