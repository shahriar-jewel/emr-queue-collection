import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { NextFunction } from "express";
import { HttpRequest, HttpResponse } from "../core/Types";

export function validationMiddleware<T>(dtoClass: any, viewName: string): (req: HttpRequest, res: HttpResponse, next: NextFunction) => void {
    return async (req: HttpRequest, res: HttpResponse, next: NextFunction) => {
        try {
            // Convert request body to an instance of the DTO
            const dtoInstance = plainToInstance(dtoClass, req.body);

            // Validate the DTO instance
            const errors = await validate(dtoInstance);

            if (errors.length > 0) {
                // Collect all the validation messages into an array
                const validationMessages = errors.flatMap(error =>
                    Object.values(error.constraints || {})
                );
                const numberedMessages = validationMessages.map((message, index) => `${index + 1}. ${message}`);

                if(viewName === 'api') {
                    return res.json({
                        status: false,
                        message: numberedMessages.join(', '),
                        data: null,
                    });
                }

                res.bag.errorMessage = numberedMessages.join(', ');
                return res.view(viewName);
            } else {
                req.body = dtoInstance;
            }

            return next();
        } catch (error) {
            return next(error);
        }
    };
}



