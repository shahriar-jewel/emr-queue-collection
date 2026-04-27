import { NextFunction } from "express";
import { HttpRequest, HttpResponse } from "../core/Types";

// global error handler
export function errorHandler(err: any, req: HttpRequest, res: HttpResponse, next: NextFunction) {
    const message = err.message || "Internal server error";

    res.bag.errorMessage = message;
    return res.view('404page');
}

export function notFoundHandler(req: HttpRequest, res: HttpResponse, next: NextFunction) {
    const response: { status: number; error: boolean; message: string; data: null } = {
        status: 404,
        error: true,
        message: "Endpoint not found",
        data: null,
    };
    res.bag.errorMessage = response.message;
    return res.view('404page');
}
