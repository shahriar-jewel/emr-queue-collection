import { Config } from "../../../core/Config";
import { AppDataSource } from "../../../init";
import { IPatientRepository } from "../interfaces/patient.interface";
import { PatientModel } from "../models/patient.model";

export class PatientRepository implements IPatientRepository {
    private patientModel = AppDataSource.getRepository(PatientModel);

    /**
     * Find patient by phbl, empId, or phone
     */
    public async getPatient(searchStr: string): Promise<PatientModel | null> {
        return this.patientModel.findOne({
            where: [
                { phbl: searchStr },
                { phone: searchStr },
                { empId: searchStr },
            ],
        });
    }
}
