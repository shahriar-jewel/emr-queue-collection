import fs from "fs";
import { Config } from "../../../core/Config";
import { Controller } from "../../../core/Controller";
import { HttpRequest } from "../../../core/Types";
import { HttpResponse } from "../../../core/Types";
import { NextFunc } from "../../../core/Types";
import { validationMiddleware } from "../../../validators/form.validation";
import { CouponService } from "../services/coupon.service";
import { v4 as uuidv4 } from "uuid";

const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class CouponController extends Controller {
    private couponService: CouponService;
    private auth = { private: true, public: false };

    constructor() {
        super();
        this.couponService = this.getService("CouponService");
    }

    public onRegister(): void {
        this.onGet("/coupons", [], this.auth.private, this.index);
        this.onGet("/api/coupons", [], this.auth.private, this.getAll);
        this.onPost("/api/coupons", [], this.auth.private, this.create);
        this.onPost("/api/coupons/assign", [], this.auth.private, this.assignCoupon);
        this.onGet("/api/coupons/edit/:couponId", [], this.auth.private, this.edit);
        this.onPut("/api/coupons/update/:couponId", [], this.auth.private, this.update);
        // this.onDelete("/api/coupons/:couponId", [], this.auth.private, this.delete);
    }

    public index(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        resp.view('coupon/index');
    }

    public async getAll(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const status = typeof req.query.status === "string" ? req.query.status : undefined;
            const page = Number(req.query.page) || 1;
            const pageSize = Number(req.query.pageSize) || 10;
            const search = typeof req.query.search === "string" ? req.query.search : undefined;
            const result = await this.couponService.getAll(status, page, pageSize, search);
            return resp.status(200).json(result);
        } catch (error) {
            console.error("❌ Error fetching coupos:", error);
            return resp.status(500).json({ error: "Failed to fetch coupons" });
        }
    }

    public async create(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const couponId = uuidv4();
            const createdBy = req.user.userId;
            const cappedDiscount = req.body.cappedDiscount === "" ? 0 : req.body.cappedDiscount;
            const couponData = { ...req.body, couponId, createdBy, cappedDiscount };
            const result = await this.couponService.create(couponData);
            return resp.json({ status: true, message: "Coupon added successfully!", data: '' });
        } catch (err) {
            return resp.json({ status: false, message: err.message, data: '' });
        }
    }

    public async edit(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const couponId = req.params.couponId;
            const result = await this.couponService.edit(couponId);
            return resp.json({ status: true, message: "Coupon data!", data : {...result} });
        } catch (err) {
            resp.json({ status: false, message: err.message });
        }
    }

    public async update(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const couponId = req.params.couponId;
            const result = await this.couponService.update(couponId, req.body);
            return resp.json({ status: true, message: "Coupon updated successfully!", data: '' });
        } catch (err) {
            resp.json({ status: false, message: err.message });
            return resp.json({ status: false, message: err.message, data: '' });
        }
    }

    public async assignCoupon(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        try {
            const assignments = req.body;
            await this.couponService.assignCoupon([assignments]);
            return resp.json({ status: true, message: "Coupon assigned successfully!", data: '' });
        } catch (error) {
            console.error("❌ Error assigning coupons:", error);
            return resp.json({ status: false, message: "Failed to assign coupons", data: '' });
        }
    }
}