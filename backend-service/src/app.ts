
// System
import path from "path";
import fs from "fs";
import { exit } from "process";

// Core
// import { mongoInit } from "./init";
import { Application } from "./core/Application";
import { Config } from "./core/Config";
import { Role } from "./core/IUserProvider";
import cron from "node-cron";

// Formatters
import { dateFormatter } from "./ftms/date";

// Controllers
import { LoginService } from "./modules/rbac/user/services/LoginService";
import { LoginController } from "./modules/rbac/user/controllers/LoginController";
import { UserRepository } from "./modules/rbac/user/repositories/UserRepository";
import { LabReportController } from "./modules/report/controllers/lab-report.controller";
import { AppDataSource, initializeDatabase } from "./init";
import { DashboardController } from "./modules/rbac/user/controllers/DashboardController";
import { SignUpController } from "./modules/rbac/user/controllers/SignUpController";
import { SignUpService } from "./modules/rbac/user/services/SignUpService";
import { OracleDbService } from "./utils/oracle-connection";
import { EmailService } from "./modules/report/services/email.service";
import { RoleController } from "./modules/rbac/role/controllers/role.controller";
import { RoleRepository } from "./modules/rbac/role/repositories/role.repository";
import { RoleService } from "./modules/rbac/role/services/role.service";
import { ImagingController } from "./modules/product/controllers/imaging.controller";
import { ImagingService } from "./modules/product/services/imaging.service";
import { ImagingRepository } from "./modules/product/repositories/imaging.repository";
import { CareController } from "./modules/product/controllers/care.controller";
import { CareService } from "./modules/product/services/care.service";
import { CareRepository } from "./modules/product/repositories/care.repository";
import { ProcedureController } from "./modules/product/controllers/procedure.controller";
import { ProcedureService } from "./modules/product/services/procedure.service";
import { ProcedureRepository } from "./modules/product/repositories/procedure.repository";
import { PackageController } from "./modules/product/controllers/package.controller";
import { PackageService } from "./modules/product/services/package.service";
import { PackageRepository } from "./modules/product/repositories/package.repository";
import { CouponController } from "./modules/coupon/controllers/coupon.controller";
import { CouponService } from "./modules/coupon/services/coupon.service";
import { CouponRepository } from "./modules/coupon/repositories/coupon.repository";
import { OrderController } from "./modules/order/controllers/order.controller";

// config
const CONFIG_FILE = "config.json";

if (!fs.existsSync(CONFIG_FILE)) {
    console.warn(`Can't find '${CONFIG_FILE}' please make sure config file is present in the current directory`);
    exit(0);
}

const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync(CONFIG_FILE).toString()));

// Initialize mongo db
// mongoInit(APP_CONFIG.mongoUrl);

const app = Application.getInstance(APP_CONFIG);

app.viewDir("views");
app.viewEngine("pug");
app.setStatic(path.join(__dirname, "public"), { maxAge: 0 }); // 31557600000 turned off caching for now

// Setup menu
app.setMenu("main", {
    items: [
        { name: "Dashboard", path: "/", for: [Role.Admin] },
        { name: "Report", path: "/report/weight-data", for: [Role.Admin, Role.Agent, Role.Customer] },
        { name: "<i class='large material-icons'>people</i>", path: "/users", for: [Role.Admin] },
        { name: "<i class='large material-icons'>security</i>", path: "/password/change", for: [Role.Admin] },
        { name: "<i class='large material-icons'>exit_to_app</i>", path: "/logout", for: [Role.Admin] }
    ]
})

// Add any formatters, you can access it by fmt.date in views like fmt.date.ymd()
app.setFormatter("date", dateFormatter);


app.set("UserRepository", new UserRepository());
app.set("RoleRepository", new RoleRepository());
app.set("ImagingRepository", new ImagingRepository());
app.set("CareRepository", new CareRepository());
app.set("ProcedureRepository", new ProcedureRepository());
app.set("PackageRepository", new PackageRepository());
app.set("CouponRepository", new CouponRepository());

app.set("SignUpService", new SignUpService(app.get("UserRepository"), AppDataSource));
app.set("EmailService", new EmailService());
app.set("LoginService", new LoginService(app.get("UserRepository")));
app.set("RoleService", new RoleService(app.get("RoleRepository")));
app.set("CareService", new CareService(app.get("CareRepository")));
app.set("ImagingService", new ImagingService(app.get("ImagingRepository")));
app.set("ProcedureService", new ProcedureService(app.get("ProcedureRepository")));
app.set("PackageService", new PackageService(app.get("PackageRepository")));
app.set("CouponService", new CouponService(app.get("CouponRepository")));

// Initialize and set the mailer to use
// const Mailer = new SMTPMailer(APP_CONFIG.smtp);
// app.set("Mailer", Mailer);

app.registerController(SignUpController);
app.registerController(LoginController);
app.registerController(DashboardController);
app.registerController(LabReportController);
app.registerController(RoleController);
app.registerController(CareController);
app.registerController(ImagingController);
app.registerController(ProcedureController);
app.registerController(PackageController);
app.registerController(CouponController);
app.registerController(OrderController);

// Finally setup the cron jobs
// cron.schedule("* * * * *", async () => {
//     try {
//         const labReportService = app.get<LabReportService>("LabReportService");
//         const emailService = app.get<EmailService>("EmailService");
//         await SendReportMail(AppDataSource, labReportService, emailService);
//     } catch (error) {
//         console.error("Error executing SendReportMail Cron:", error);
//     }
// });


// app.setupHandlers();

// Initialize database and then start the app
initializeDatabase()
    .then(async () => {
        // Start the Express server after the database connection is successful
        app.listen(APP_CONFIG.port, () => {
            console.log(`Server started at http://localhost:${APP_CONFIG.port}`);
        });
    })
    .catch(err => {
        console.error('Error during application setup:', err);
        process.exit(1); // Exit the process if initialization fails
    });

