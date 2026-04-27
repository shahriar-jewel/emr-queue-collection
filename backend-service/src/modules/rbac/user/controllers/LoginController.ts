import { Controller } from "../../../../core/Controller";
import { NextFunc, HttpRequest, HttpResponse } from "../../../../core/Types";
import { LoginService } from "../services/LoginService";
import { validationMiddleware } from "../../../../validators/form.validation";
import { SignUpService } from "../services/SignUpService";
import { Config } from "../../../../core/Config";
import fs from "fs";
import crypto from "crypto";
const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class LoginController extends Controller {

    private loginService: LoginService;
    private signupService: SignUpService;
    private auth = { private: true, public: false };

    constructor() {
        super();
        this.loginService = this.getService("LoginService");
        this.signupService = this.getService("SignUpService");
    }

    public onRegister(): void {
        this.onGet("/", [], this.auth.public, this.loginView);

        // Handle login form submission and redirect to OTP verification
        this.onPost("/login", [], this.auth.public, this.loginCheck);

        this.onGet("/logout", [], this.auth.public, this.logout);
    }

    public loginView(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        resp.view('login');
    }

    public async loginCheck(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        const empId = req.body.empId;
        const password = req.body.password;
        const ref = typeof req.query.ref !== "undefined" ? req.query.ref as string : '/dashboard';
        try {
            // Authenticate user with empId and password
            const user = await this.signupService.getByEmpId(empId);
            if (!user || !user.isActive || user.password !== this.digestPassword(password)) {
                resp.bag.errorMessage = 'Invalid empId or password!';
                return resp.view('login');
            }

            const jwtToken = await this.loginService.generateToken(user.userId, user.username, user.roleId);

            resp.cookie('auth_token', jwtToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production' && req.protocol === 'https',  // Only secure in production with HTTPS
                maxAge: 120 * 60 * 1000,
                sameSite: 'strict'
            });

            return resp.redirect(ref);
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

    public logout(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        // Clear the auth token by setting an expired cookie
        resp.cookie('auth_token', '', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            expires: new Date(0),  // Set the expiration date to the past to delete the cookie
            sameSite: 'strict'
        });

        // Destroy the session
        req.session.destroy((err) => {
            if (err) {
                return next(err);  // Handle error
            }
            // Redirect to the login page after logout
            return resp.redirect('/');
        });
    }
}
