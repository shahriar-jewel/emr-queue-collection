import { Controller } from "../../../../core/Controller";
import { NextFunc, HttpRequest, HttpResponse } from "../../../../core/Types";


export class DashboardController extends Controller {

    private auth = { private: true, public: false };

    public onRegister(): void {
        this.onGet("/dashboard", [], this.auth.private, this.index);
    }

    /**
     * Shall provide the dashboard interface with stats data
     */
    public async index(req: HttpRequest, res: HttpResponse, next: NextFunc) {
        res.bag.pageTitle = "DEO portal | Dashboard"
        const stats: any = [];

        stats.total_sessions = 1;
        stats.today_sessions = 2;
        stats.total_users = 3;

        res.bag.stats = stats;
        res.view('dashboard/admin');
    }
}