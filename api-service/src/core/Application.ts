import { ActionCallback, HttpMethods } from "./Action";
import { Dictionary } from "./Dictionary";
import { Controller } from "./Controller";
import express, { Express } from "express";
import { IUserProvider } from "./IUserProvider";
import { NextFunc, HttpRequest, HttpResponse, PathParam } from "./Types";
import { Authenticator } from "./Authenticator";
import { Session } from "./Session";
import CookieParser from "cookie-parser";
import bodyParser from "body-parser";
import { Config } from "./Config";
import { Middleware } from "./Middleware";
import { Extention } from "./Extention";
import { Menu } from "./Menu";
import { IMailer } from "./IMailer";
import cors from 'cors';
import { errorHandler, notFoundHandler } from "../middlewares/error-handler.middleware";
import jwt from "jsonwebtoken";
import { createResponse } from "../utils/response";
import crypto from 'crypto';
import fs from "fs";
const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class Application {
    private static instance: Application;
    private services: Dictionary<any>;
    private Controllers: Controller[];
    private menus: Dictionary<Menu>;
    private formatters: Dictionary<any>;
    private globalPrefix: string;

    // Injected dependencies
    public UserProvider: IUserProvider;
    public Express: Express;    // Public in case we need to add additional customization from app.ts
    public Mailer: IMailer;
    private Authenticator: Authenticator;
    private Session: Session;

    public constructor(public config: Config, globalPrefix: string = "") {
        this.globalPrefix = globalPrefix;
        this.services = new Dictionary<any>();
        this.Controllers = new Array<Controller>();
        this.menus = new Dictionary<Menu>();
        this.formatters = new Dictionary<any>();

        // Create an express app and bind to our system
        this.set("Express", express());

        const allowedOrigins = [
            APP_CONFIG.backendServiceBaseUrl,
            APP_CONFIG.frontendServiceBaseUrl
        ];

        this.Express.use(cors({
            origin: APP_CONFIG.frontendServiceBaseUrl, // Allow frontend origin
            credentials: true, // If you're using cookies or Authorization headers
        }));

        // Parse incoming request bodies
        this.Express.use(bodyParser.json());
        this.Express.use(bodyParser.urlencoded({ extended: true }));
        this.Express.use(CookieParser(config.cookieSecret));

        // Make session available to all controllers
        this.set("Session", new Session());
        this.set("Authenticator", new Authenticator(this));
        this.set("config", config);

        // Register session middleware
        this.use(new Extention());
        this.use(this.Session);
        this.use(this.Authenticator);
    }

    // Static method to retrieve or create the instance
    public static getInstance(config?: Config, globalPrefix: string = ""): Application {
        if (!Application.instance) {
            if (!config) {
                throw new Error("Application instance not initialized yet, config is required.");
            }
            Application.instance = new Application(config, globalPrefix);
        }
        return Application.instance;
    }

    public registerAction(context: Controller, method: HttpMethods, route: PathParam, middlewares: any[] = [], auth: boolean, callback: ActionCallback): void {

        const wrappedCb = this.execute(context, callback, auth);
        const fullRoute = `${this.globalPrefix}${route}`;

        switch (method) {
            case HttpMethods.GET:
                this.Express.get(fullRoute, ...middlewares, wrappedCb);
                break;
            case HttpMethods.POST:
                this.Express.post(fullRoute, ...middlewares, wrappedCb);
                break;
            case HttpMethods.PUT:
                this.Express.put(fullRoute, ...middlewares, wrappedCb);
                break;
            case HttpMethods.PATCH:
                this.Express.patch(fullRoute, ...middlewares, wrappedCb);
                break;
            case HttpMethods.DELETE:
                this.Express.delete(fullRoute, ...middlewares, wrappedCb);
                break;
        }
    }

    public registerController(ControllerClass: typeof Controller): void {
        const controller: Controller = new ControllerClass();
        controller.Register(this);
        this.Controllers.push(controller);
    }

    private execute(context: Controller, callback: ActionCallback, auth: boolean) {
        return (req: HttpRequest, resp: HttpResponse, next: NextFunc) => {
            if (auth === true) {
                const authHeader = req.headers["authorization"];

                if (!authHeader || !authHeader.startsWith("Bearer ")) {
                    return resp.status(401).json(
                        createResponse(401, "No token provided or bad format. Please log in", {})
                    );
                }

                const token = authHeader.split(" ")[1];

                jwt.verify(token, this.config.authSecret as string, (err: any, user: any) => {
                    if (err) {
                        return resp.status(403).json(
                            createResponse(403, "Invalid or expired token. Please log in again", {})
                        );
                    } else {
                        req.user = user;
                        callback.call(context, req, resp, next);
                    }
                });
            } else {
                callback.call(context, req, resp, next);
            }
        };
    }

    public setFormatter(name: string, value: unknown) {
        this.formatters.Add(name, value);
    }

    public use(middleware: Middleware): void {
        this.Express.use((req: HttpRequest, resp: HttpResponse, next: NextFunc) => {
            middleware.process(req, resp, next);
        });
    }

    public setStatic(root: string, options?: {}) {
        this.Express.use(express.static(root, options));
    }

    public viewDir(root: string): void {
        this.Express.set("views", root);
    }

    public viewEngine(name: string): void {
        this.Express.set("view engine", name);
    }

    public setMenu(name: string, menu: Menu): void {
        this.menus.Add(name, menu);
    }

    public getMenu(name: string): Menu {
        return this.menus.Item(name);
    }

    public set(name: string, value: unknown): void {
        this.services.Add(name, value);
        Object.defineProperty(this, name, {
            get() {
                return value;
            }
        });

        for (const controller of this.Controllers) {
            Object.defineProperty(controller, name, {
                get() {
                    return value;
                }
            });
        }
    }

    public get<T>(name: string): T {
        if (this.services.ContainsKey(name)) {
            return this.services.Item(name);
        }
    }

    public getController<T extends Controller>(ControllerClass: new (...args: any[]) => T): T | undefined {
        return this.Controllers.find(c => c instanceof ControllerClass) as T | undefined;
    }

    public getServiceNames(): string[] {
        return this.services.Keys();
    }

    public listen(port: number, callback?: (...args: any[]) => void): void {
        this.Express.listen(port, callback);
    }

    public setupHandlers(): void {
        this.Express.use(notFoundHandler);
        this.Express.use(errorHandler);
    }
}
