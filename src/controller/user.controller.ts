import { Request, Response, NextFunction } from "express";
import { LoginHeaderRequest } from "../model/header.model";
import { UserService } from "../service/user.service";
import { activityLogger } from "../application/logging";

export class UserController {
    static async login(req: Request, res: Response, next: NextFunction) {
        try {
            const request: LoginHeaderRequest = (req as any)
                .user as LoginHeaderRequest;
            const data = await UserService.login(request);
            activityLogger.info("LOGIN_SUCCESS", {
                url: req.originalUrl,
                request: {
                    username: request.username,
                },
                response: {
                    metadata: {
                        message: "Login berhasil",
                        code: 200,
                    },
                },
                ip_address: req.ip,
                user_agent: req.get("User-Agent"),
            });
            res.status(200).json(data);
        } catch (e) {
            next(e);
        }
    }
}
