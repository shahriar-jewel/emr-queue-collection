import { AppDataSource } from "../../../init";
import { PatientModel } from "../../patient/models/patient.model";
import { DailyTokenModel, TokenStatus } from "../../token/models/token.model";
import { DoctorModel } from "../../doctor/models/doctor.model";
import { NurseModel } from "../../nurse/models/nurse.model";
import { NursePatientModel, PatientPriority } from "../../nurse/models/nurse-patient.model";
import { IDashboardRepository } from "../interfaces/dashboard.interface";
import { DoctorPatientModel } from "../../doctor/models/doctor-patient.model";
import { In } from "typeorm";

export class DashboardRepository implements IDashboardRepository {
    private tokenModel = AppDataSource.getRepository(DailyTokenModel);
    private nursePatientModel = AppDataSource.getRepository(NursePatientModel);
    private doctorPatientModel = AppDataSource.getRepository(DoctorPatientModel);

    public async getDashboardQueueState() {

        const today = new Date().toLocaleDateString("en-CA");

        // Next tokens
        const nextTokensData = await this.tokenModel.find({
            where: {
                status: TokenStatus.ACTIVE,
                attendance: true,
                assignedToQueue: true,
                tokenDate: today
            },
            order: { updatedAt: "ASC" },
        });

        const nextTokens = nextTokensData.map(t => t.tokenNumber);

        // Nurse room wise grouping
        const nursePatients = await this.nursePatientModel.find({
            where: {
                token: {
                    status: In([TokenStatus.WAITING, TokenStatus.IN_CARE]),
                    tokenDate: today
                }
            },
            relations: ["nurse", "nurse.user", "token"],
            order: { assignedTime: "ASC" },
        });

        const nurseRoomMap: Record<string, number[]> = {};

        nursePatients.forEach((np) => {
            if (!np.token || !np.nurse) return;

            const roomKey = `Nurse Room ${np.nurse.roomNo}`;
            if (!nurseRoomMap[roomKey]) nurseRoomMap[roomKey] = [];

            nurseRoomMap[roomKey].push(np.token.tokenNumber);
        });

        const nurseRooms = Object.entries(nurseRoomMap).map(([roomNumber, tokens]) => ({
            roomNumber,
            tokenNumber: tokens.join(", "),
        }));

        // Doctor room wise grouping
        const doctorPatients = await this.doctorPatientModel.find({
            where: {
                token: {
                    status: In([TokenStatus.IN_DOCTOR_QUEUE, TokenStatus.IN_SERVING]),
                    tokenDate: today
                }
            },
            relations: ["doctor", "doctor.user", "token"],
            order: { assignedTime: "ASC" },
        });

        const doctorRoomMap: Record<string, number[]> = {};

        doctorPatients.forEach((dp) => {
            if (!dp.token || !dp.doctor) return;

            const roomKey = `Doctor Room ${dp.doctor.roomNo}`;
            if (!doctorRoomMap[roomKey]) doctorRoomMap[roomKey] = [];

            doctorRoomMap[roomKey].push(dp.token.tokenNumber);
        });

        const doctorRooms = Object.entries(doctorRoomMap).map(([roomNumber, tokens]) => ({
            roomNumber,
            tokenNumber: tokens.join(", "),
        }));

        return {
            nurseRooms,
            doctorRooms,
            nextTokens
        };
    }
}






