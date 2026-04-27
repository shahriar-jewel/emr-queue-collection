import fs from "fs-extra";
import { Config } from "../../../core/Config";
import { Controller } from "../../../core/Controller";
import { HttpRequest } from "../../../core/Types";
import { HttpResponse } from "../../../core/Types";
import { NextFunc } from "../../../core/Types";
import { PackageService } from "../services/package.service";
import { multipartMiddleware } from "../../../validators/multipart.validation";
import { validationMiddleware } from "../../../validators/form.validation";
import { ProductDto } from "../dtos/product.dto";
import { v4 as uuidv4 } from "uuid";
import { CouponService } from "../../coupon/services/coupon.service";
const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class PackageController extends Controller {

    private packageService: PackageService;
    private couponService: CouponService;
    private auth = { private: true, public: false };

    constructor() {
        super();
        this.packageService = this.getService("PackageService");
        this.couponService = this.getService("CouponService");
    }

    public onRegister(): void {
        this.onGet("/packages", [], this.auth.private, this.index);
        this.onGet("/api/products", [], this.auth.private, this.getAll);
        this.onPost("/api/packages/create", [], this.auth.private, this.create);
        this.onGet("/api/packages/edit/:productId", [], this.auth.private, this.edit);
        this.onPut("/api/packages/update/:productId", [multipartMiddleware, validationMiddleware(ProductDto, 'api')], this.auth.private, this.update);
        this.onGet("/api/packages/sync", [], this.auth.private, this.syncServiceFromHIS);
    }

    public async index(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        const coupons = await this.couponService.getCoupons();
        resp.bag.coupons = coupons;
        resp.view('package/index');
    }

    public async getAll(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const isFeatured = typeof req.query.isFeatured === "string" ? req.query.isFeatured : undefined;
            const status = typeof req.query.status === "string" ? req.query.status : undefined;
            const page = Number(req.query.page) || 1; // Convert to number, default to 1
            const pageSize = Number(req.query.pageSize) || 10; // Convert to number, default to 10
            const search = typeof req.query.search === "string" ? req.query.search : undefined; // Ensure it's a string
            const category = typeof req.query.category === "string" ? req.query.category : undefined;
            const result = await this.packageService.getAll(isFeatured, status, page, pageSize, category, search);
            return resp.status(200).json(result);
        } catch (error) {
            console.error("❌ Error fetching packages:", error);
            return resp.status(500).json({ error: "Failed to fetch packages" });
        }
    }

    public async create(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const productId = req.params.productId;
            const packageData = await this.packageService.getByProductId(productId);
            return resp.json('this is create');
        } catch (error) {
            throw new Error(error.message);
        }
    }

    public async edit(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const productId = req.params.productId;
            const packageData = await this.packageService.getByProductId(productId);
            return resp.json(packageData);
        } catch (error) {
            throw new Error(error.message);
        }
    }

    public async update(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        const uploadDir = "./build/public/uploads/";

        try {
            // Ensure the upload directory exists
            await fs.ensureDir(uploadDir);

            const productId = req.params.productId;
            const { name, price, position, discount, status, isFeatured, description, image } = req.body;

            // Fetch existing package data
            const existingPackage = await this.packageService.getByProductId(productId);
            if (!existingPackage) {
                return resp.json({ status: false, message: "Package not found!" });
            }

            let imageUrl = existingPackage.thumbnailImage; // Default to existing image

            if (image && image.originalFilename) {
                const timeNow = Date.now();
                const newFileName = `${timeNow}_${image.originalFilename}`;
                const newFilePath = `${uploadDir}${newFileName}`;

                // Move new image to the uploads directory
                await fs.move(image.path, newFilePath);

                // Unlink the previous image (if exists)
                if (imageUrl && fs.existsSync(`${uploadDir}${imageUrl}`)) {
                    await fs.unlink(`${uploadDir}${imageUrl}`);
                }

                imageUrl = newFileName;
            }

            // Update package details
            await this.packageService.update(productId, {
                name,
                price,
                position,
                discount,
                status,
                isFeatured,
                description,
                thumbnailImage: imageUrl,
                updatedBy: req.user.userId,
                updatedAt: new Date(),
            });

            return resp.json({ status: true, message: "Package updated successfully!" });

        } catch (error) {
            console.error("❌ Error updating package:", error);
            return resp.status(500).json({ status: false, message: "Failed to update package!" });
        }
    }


    public async syncServiceFromHIS(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const data = await this.packageService.sync();
            return resp.json({ status: true, message: "Package synchronization completed successfully." });
        } catch (error) {
            throw new Error(error.message)
        }
    }
}
