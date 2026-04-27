// System
import "reflect-metadata";
import path from "path";
import fs from "fs";
import { exit } from "process";

// Core
import { Application } from "./core/Application";
import { Config } from "./core/Config";
import { Role } from "./core/IUserProvider";

// Utils
import { initializeSocket } from "./utils/socket";

// Formatters
import { dateFormatter } from "./ftms/date";

// Init
import { initializeDatabase } from "./init";

// Controllers
import { SignUpController } from "./modules/auth/controllers/signup.controller";
import { TokenController } from "./modules/token/controllers/token.controller";
import { PatientController } from "./modules/patient/controllers/patient.controller";

// Services & Repositories
import { PatientService } from "./modules/patient/services/patient.service";
import { PatientRepository } from "./modules/patient/repositories/patient.repository";
import { TokenService } from "./modules/token/services/token.service";
import { TokenRepository } from "./modules/token/repositories/token.repository";
import { FDEController } from "./modules/fde/controllers/fde.controller";
import { NurseService } from "./modules/nurse/services/nurse.service";
import { NurseRepository } from "./modules/nurse/repositories/nurse.repository";
import { NurseController } from "./modules/nurse/controllers/nurse.controller";
import { SignInController } from "./modules/auth/controllers/signin.controller";
import { UserRepository } from "./modules/auth/repositories/user.repository";
import { SignInService } from "./modules/auth/services/signin.service";
import { DoctorService } from "./modules/doctor/services/doctor.service";
import { DoctorRepository } from "./modules/doctor/repositories/doctor.repository";
import { DoctorController } from "./modules/doctor/controllers/doctor.controller";
import { DashboardController } from "./modules/dashboard/controllers/dashboard.controller";
import { DashboardService } from "./modules/dashboard/services/dashboard.service";
import { DashboardRepository } from "./modules/dashboard/repositories/dashboard.repository";
import { PrescriptionController } from "./modules/doctor/controllers/prescription.controller";
import { InvoiceController } from "./modules/invoice/controllers/invoice.controller";
import { SignUpService } from "./modules/auth/services/signup.service";

// -----------------------------------------------------------
// CONFIGURATION SETUP
// -----------------------------------------------------------

const CONFIG_FILE = "config.json";

if (!fs.existsSync(CONFIG_FILE)) {
    console.error(`❌ Missing '${CONFIG_FILE}'. Please make sure it exists in the project root.`);
    exit(1);
}

const APP_CONFIG: Config = new Config(
    JSON.parse(fs.readFileSync(CONFIG_FILE, "utf-8"))
);

// -----------------------------------------------------------
// APPLICATION INITIALIZATION
// -----------------------------------------------------------

const app = Application.getInstance(APP_CONFIG, "/api/v1");

app.viewDir("views");
app.viewEngine("pug");
app.setStatic(path.join(__dirname, "public"), { maxAge: 0 });

// Setup menu
app.setMenu("main", {
    items: [
        { name: "Dashboard", path: "#", for: [Role.Superadmin, Role.Admin, Role.ECMember, Role.Member] }
    ]
});

// Add formatters (usable in views as fmt.date.ymd())
app.setFormatter("date", dateFormatter);

// -----------------------------------------------------------
// DEPENDENCY INJECTION (Repositories & Services)
// -----------------------------------------------------------

app.set("PatientRepository", new PatientRepository());
app.set("TokenRepository", new TokenRepository());
app.set("NurseRepository", new NurseRepository());
app.set("UserRepository", new UserRepository());
app.set("DoctorRepository", new DoctorRepository());
app.set("DashboardRepository", new DashboardRepository());

app.set("PatientService", new PatientService(app.get("PatientRepository")));
app.set("TokenService", new TokenService(app.get("TokenRepository"), app.get("NurseRepository")));
app.set("NurseService", new NurseService(app.get("NurseRepository"), app.get("TokenRepository")));
app.set("DoctorService", new DoctorService(app.get("DoctorRepository")));
app.set("DashboardService", new DashboardService(app.get("DashboardRepository")));
app.set("SignInService", new SignInService(app.get("UserRepository")));
app.set("SignUpService", new SignUpService(app.get("UserRepository")));

// -----------------------------------------------------------
// START SERVER (with DB + Socket initialization)
// -----------------------------------------------------------

initializeDatabase()
    .then(async () => {
        // Initialize Socket.IO and attach to Express app
        const { io, server } = initializeSocket(app);

        // Store socket instance globally (for controllers)
        app.set("io", io);

        // Register controllers AFTER socket is initialized
        app.registerController(TokenController);
        app.registerController(PatientController);
        app.registerController(FDEController);
        app.registerController(NurseController);
        app.registerController(DoctorController);
        app.registerController(DashboardController);
        app.registerController(PrescriptionController);
        app.registerController(InvoiceController);
        app.registerController(SignUpController);
        app.registerController(SignInController);

        // Setup error handlers and middleware
        app.setupHandlers();

        // Start HTTP server
        server.listen(APP_CONFIG.port, () => {
            console.log(`🚀 Server started at http://localhost:${APP_CONFIG.port}`);
            console.log(`⚡ Socket.io initialized and ready.`);
        });
    })
    .catch((err) => {
        console.error("❌ Error during application setup:", err);
        process.exit(1);
    });
