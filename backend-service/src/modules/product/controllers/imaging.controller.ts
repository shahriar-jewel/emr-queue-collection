import fs from "fs";
import { Config } from "../../../core/Config";
import { Controller } from "../../../core/Controller";
import { HttpRequest } from "../../../core/Types";
import { HttpResponse } from "../../../core/Types";
import { NextFunc } from "../../../core/Types";
import { CareService } from "../services/care.service";
import { OracleDbService } from "../../../utils/oracle-connection";
import { ImagingService } from "../services/imaging.service";
const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class ImagingController extends Controller {

    private imagingService: ImagingService;
    private auth = { private: true, public: false };

    constructor() {
        super();
        this.imagingService = this.getService("ImagingService");
    }

    public onRegister(): void {
        this.onGet("/imaging/services", [], this.auth.private, this.index);
        this.onGet("/api/imaging/edit/:productId", [], this.auth.private, this.edit);
        this.onPut("/api/imaging/update/:productId", [], this.auth.private, this.update);
        this.onGet("/api/imaging/services/sync", [], this.auth.public, this.syncServiceFromHIS);
    }

    public index(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        resp.view('imaging-service/index');
    }

    public async edit(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const productId = req.params.productId;
            const imagingData = await this.imagingService.getByProductId(productId);
            return resp.json(imagingData);
        } catch (error) {
            throw new Error(error.message);
        }
    }

    public async update(req: HttpRequest, resp: HttpResponse, next: NextFunc) {

        try {
            const productId = req.params.productId;
            const { status, isFeatured } = req.body;

            // Fetch existing imaging data
            const existingItem = await this.imagingService.getByProductId(productId);
            if (!existingItem) {
                return resp.json({ status: false, message: "Imaging service not found!" });
            }

            // Update package details
            await this.imagingService.update(productId, {
                status,
                isFeatured,
                updatedBy: req.user.userId,
                updatedAt: new Date(),
            });

            return resp.json({ status: true, message: "Service updated successfully!", data: req.body });

        } catch (error) {
            console.error("❌ Error updating imaging service:", error);
            return resp.status(500).json({ status: false, message: "Failed to update imaging service!" });
        }
    }

    public async syncServiceFromHIS(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const data = await this.imagingService.sync();
            return resp.json({ status: true, message: "Imaging Service synchronization completed successfully." });
        } catch (error) {
            throw new Error(error.message);
        }
    }
}
