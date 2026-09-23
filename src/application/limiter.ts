import rateLimit from "express-rate-limit";

export const limiter = rateLimit({
    windowMs: 1000,
    limit: 20,
    message: {
        metadata: {
            message: "Too many requests, please try again later.",
            code: 429,
        },
    },
    standardHeaders: true,
    legacyHeaders: false,
});