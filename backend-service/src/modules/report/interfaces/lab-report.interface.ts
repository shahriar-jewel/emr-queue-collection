export interface ILabResult {
    labResultIds: string;
    status: string;
}

export interface ILabReportRepository {
    storeLabResultData(labResultData: {
        id: string;
        email: string;
        mrno: string;
        patientName: string;
        labServiceName: string;
    }[]): Promise<void>;

    fetchEmailSentData(page: number, limit: number): Promise<any>;
}
