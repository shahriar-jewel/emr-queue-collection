export interface IDashboardRepository {
    /**
     * Get dashboard queue state
     */
    getDashboardQueueState(): Promise<any>;
}
