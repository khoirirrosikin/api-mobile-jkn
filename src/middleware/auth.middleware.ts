import { Request, Response, NextFunction } from "express";
import { EncryptionUtil } from "../utils/encrypt.util";
import { JwtUtil } from "../utils/jwt.util";

export const authMiddleware = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    const { "x-token": token, "x-username": username } = req.headers;

    if (!token || !username) {
        return res.status(400).json({
            metadata: {
                message: "Username atau token tidak boleh kosong",
                code: 400,
            },
        });
    }

    const verifyToken = await JwtUtil.verifyJWTToken(token as string);
    if (verifyToken.error || verifyToken.exp < Date.now() / 1000) {
        return res.status(401).json({
            metadata: {
                message: "Token tidak valid",
                code: 401,
            },
        });
    }

    const payload = EncryptionUtil.decrypt(verifyToken.payload);
    if (payload !== username) {
        return res.status(401).json({
            metadata: {
                message: "Token tidak valid",
                code: 401,
            },
        });
    }

    next();
};
