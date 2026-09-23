import { Response, Request, NextFunction } from "express";
import { ZodError } from "zod";
import { ResponseError } from "../error/response.error";
import { activityLogger, logger } from "../application/logging";

export const errorMiddleware = async (
    error: Error,
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    if (error instanceof ZodError) {
        activityLogger.error(`ZOD_VALIDATION_ERROR`, {
            url: req.originalUrl,
            request: req.body,
            response: {
                metadata: {
                    message: error.issues.map(
                        (issue) =>
                            `[${issue.path.join(".")}] : ${issue.message}`,
                    ),
                    code: 400,
                },
            },
            ip_address: req.ip,
            user_agent: req.get("User-Agent"),
        });
        res.status(400).json({
            metadata: {
                message: error.issues[0]?.message || "data tidak valid",
                code: 400,
            },
        });
    } else if (error instanceof ResponseError) {
        const response = {
            metadata: {
                message: error.message,
                code: error.statusCode,
            },
        };
        activityLogger.error(`VALIDATION_ERROR`, {
            url: req.originalUrl,
            request: req.body,
            response: response,
            ip_address: req.ip,
            user_agent: req.get("User-Agent"),
        });
        res.status(error.statusCode).json(response);
    } else {
        const response = {
            metadata: {
                message: "Terjadi gangguan pada sistem. Silakan coba lagi.",
                code: 500,
            },
        };
        activityLogger.error(`SERVER_ERROR`, {
            url: req.originalUrl,
            request: req.body,
            response: response,
            ip_address: req.ip,
            user_agent: req.get("User-Agent"),
            error_message: error.message,
            stack_trace: error.stack,
        });
        logger.error(`SERVER_ERROR | ${error.message} | ${error.stack}`);
        res.status(500).json(response);
    }
};
