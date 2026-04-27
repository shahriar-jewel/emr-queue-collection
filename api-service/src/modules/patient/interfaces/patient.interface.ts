import { PatientModel } from "../models/patient.model";

export interface IPatientRepository {    
    getPatient(search: string): Promise<PatientModel>;
}
