import jwt from "jsonwebtoken";

export type JwtDecodeResult = {
    payload: string;
    timestamp: number;
    exp: number;
    error?: string;
};

export class JwtUtil {
    static async createJWTToken(payload: string): Promise<string> {
        const timestamp = Math.floor(Date.now() / 1000);

        const token = jwt.sign(
            { payload, timestamp },
            process.env.JWT_SECRET!,
            {
                expiresIn: "5m",
            },
        );
        return token;
    }

    static async verifyJWTToken(token: string): Promise<JwtDecodeResult> {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JwtDecodeResult;
            return decoded;
        } catch (error) {
            return {
                error: "token tidak valid",
                payload: "",
                timestamp: 0,
                exp: 0,
            };
        }
    }
}
