import { IDashboardRepository } from "../interfaces/dashboard.interface";

export class DashboardService {
    private dashboardRepository: IDashboardRepository;

    constructor(dashboardRepository: IDashboardRepository) {
        this.dashboardRepository = dashboardRepository;
    }

    public async getDashboardQueueState() {
        return await this.dashboardRepository.getDashboardQueueState();
    }
}
