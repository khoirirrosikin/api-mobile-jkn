import { Request, Response, NextFunction } from "express";
import { UserRepository } from "../repository/user.repository";
import { activityLogger } from "../application/logging";

export const loginMiddleware = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    const { "x-username": username, "x-password": password } = req.headers;

    if (!username || !password) {
        return res.status(400).json({
            metadata: {
                message: "Username atau password tidak boleh kosong",
                code: 400,
            },
        });
    }

    const user = await UserRepository.findUser(
        username as string,
        password as string,
    );

    if (!user) {
        activityLogger.error("UNAUTHORIZED_ACCESS", {
            url: req.originalUrl,
            request: {
                username: username
            },
            response: {
                metadata: {
                    message: "Username atau password tidak valid",
                    code: 401,
                },
            },
            ip_address: req.ip,
            user_agent: req.get("User-Agent"),
        });
        return res.status(401).json({
            metadata: {
                message: "Username atau password tidak valid",
                code: 401,
            },
        });
    }

    (req as any).user = { username, password };

    next();
};
