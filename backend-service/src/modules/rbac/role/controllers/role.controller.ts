import { Controller } from "../../../../core/Controller";
import { NextFunc, HttpRequest, HttpResponse } from "../../../../core/Types";
import { validationMiddleware } from "../../../../validators/form.validation";
import { v4 as uuidv4 } from "uuid";
import { RoleService } from "../services/role.service";
import { RoleDto } from "../dtos/role.dto";
import slugify from "slugify";

export class RoleController extends Controller {

    private roleService: RoleService;
    private auth = { private: true, public: false };

    constructor() {
        super();
        this.roleService = this.getService("RoleService");
    }

    public onRegister(): void {
        this.onGet("/roles", [], this.auth.private, this.index);
        this.onPost("/roles/create", [validationMiddleware(RoleDto, 'api')], this.auth.private, this.create);
    }

    public async index(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        return resp.view('rbac/role/index');
    }

    public async create(req: HttpRequest, resp: HttpResponse, next: NextFunc) {
        const { name, description, status } = req.body;

        try {
            const isRoleExists = await this.roleService.getByName(name);

            if (isRoleExists) {
                return resp.json({
                    status: false,
                    message: "Role already exists!",
                    data: null,
                });
            } else {
                const roleId = uuidv4();
                const slug = slugify(name, { lower: true, strict: true });
                const newRole = await this.roleService.createRole({
                    roleId,
                    name,
                    slug,
                    description,
                    status : status === 1 ? status : 0,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                });
                return resp.json({
                    status: true,
                    message: "Role created successfully!",
                    data: newRole,
                });
            }
        } catch (error) {
            return resp.json({
                status: false,
                message: "An error occurred while creating the role.",
                data: error.message,
            });
        }
    }
}
