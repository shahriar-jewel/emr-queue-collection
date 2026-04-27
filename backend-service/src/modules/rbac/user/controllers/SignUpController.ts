import { Controller } from "../../../../core/Controller";
import { NextFunc, HttpRequest, HttpResponse } from "../../../../core/Types";
import { validationMiddleware } from "../../../../validators/form.validation";
import { SignUpService } from "../services/SignUpService";
import crypto from "crypto";
import { Config } from "../../../../core/Config";
import fs from "fs";
import { plainToClass } from 'class-transformer';
import { UserModel } from "../models/user.model";
import { RoleService } from "../../role/services/role.service";
import { v4 as uuidv4 } from "uuid";
import { SignupDto } from "../dtos/signup.dto";
const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class SignUpController extends Controller {

    private signupService: SignUpService;
    private roleService: RoleService;
    private auth = { private: true, public: false };

    constructor() {
        super();
        this.signupService = this.getService("SignUpService");
        this.roleService = this.getService("RoleService");
    }

    public onRegister(): void {
        this.onGet("/signup", [], this.auth.private, this.signupView);
        this.onPost("/signup", [validationMiddleware(SignupDto, 'api')], this.auth.private, this.signup);
    }

    public async signupView(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        const roles = await this.roleService.getAllRoles();
        resp.bag.roles = roles;
        resp.view('rbac/user/index');
    }

    public async signup(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        const empId = req.body.empId;
        const username = req.body.firstName +' '+ req.body.lastName;
        const password = req.body.password;
        const gender = req.body.gender;
        const dateOfBirth = req.body.dateOfBirth;
        const email = req.body.email;
        const phone = req.body.phone;
        const address = req.body.address;
        const userPassword = this.digestPassword(password);
        const roleId = req.body.roleId;
        const services = req.body.services || [];
        try {
            const isEmpIdExists = await this.signupService.getByEmpId(empId);
            if (isEmpIdExists) {
                return resp.json({
                    status: false,
                    message: "User already exists!",
                    data: null,
                });
            } else {
                const userId = uuidv4();
                const newUser = await this.signupService.createUser({
                    userId,
                    username,
                    empId,
                    password: userPassword,
                    roleId,
                    gender,
                    dateOfBirth,
                    email,
                    phone,
                    address,
                    isActive: true, // Assuming the user is active by default
                    createdAt: new Date(),
                    updatedAt: new Date(),
                }, services);
                return resp.json({
                    status: true,
                    message: "User created successfully!",
                    data: '',
                });
            }
        } catch (error) {
            resp.bag.errorMessage = error.message;
            resp.view('login');
        }
    }

    private digestPassword(pass: string): string {
        return crypto.createHmac('sha256', APP_CONFIG.authSecret)
            .update(`${pass} - ${APP_CONFIG.authSalt}`)
            .digest('hex');
    }
}
