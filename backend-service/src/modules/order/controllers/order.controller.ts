import fs from "fs"
import { Config } from "../../../core/Config"
import { Controller } from "../../../core/Controller"
import type { HttpRequest } from "../../../core/Types"
import type { HttpResponse } from "../../../core/Types"
import type { NextFunc } from "../../../core/Types"
import { validationMiddleware } from "../../../validators/form.validation"

const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()))

export class OrderController extends Controller {
  private auth = { private: true, public: false }

  constructor() {
    super()
  }

  public onRegister(): void {
    this.onGet("/orders", [], this.auth.private, this.index)
  }

  /**
   * Render orders admin page
   */
  public index = (req: HttpRequest, resp: HttpResponse, next: NextFunc) => {
    const apiService = {
        baseUrl: APP_CONFIG.apiServiceBaseUrl,
        hash: APP_CONFIG.apiServiceHash,
        phone: APP_CONFIG.apiServicePhone,
        timestamp: APP_CONFIG.apiServiceTimestamp
    };
    resp.bag.apiService = apiService;
    resp.view("order/index")
  }
}
