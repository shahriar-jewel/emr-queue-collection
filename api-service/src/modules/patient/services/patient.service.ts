
import fs from "fs";
import { Config } from "../../../core/Config";
import { IPatientRepository } from "../interfaces/patient.interface";
import { PatientModel } from "../models/patient.model";
import axios from 'axios';

const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class PatientService {
    private patientRepository: IPatientRepository;

    constructor(patientRepository: IPatientRepository) {
        this.patientRepository = patientRepository;
    }
    /**
     * Processes patient data by phbl, phone or empId
     */
    public async fetchPatient(
        searchStr: string
    ): Promise<PatientModel> {
        try {
            const patientData = await this.patientRepository.getPatient(searchStr);
            return patientData;
        } catch (error) {
            console.error("Error in processPatientData:", error);
            throw new Error("Failed to fetch patient data by specific criteria");
        }
    }
}
