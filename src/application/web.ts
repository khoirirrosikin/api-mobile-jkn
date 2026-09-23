import express from "express";
import { loginRouter, apiRouter } from "../route/api";
import { errorMiddleware } from "../middleware/error.middleware";
import { limiter } from "./limiter";

export const web = express();

web.set("trust proxy", 1);
web.use(limiter);
web.use(express.json());
web.use(loginRouter);
web.use(apiRouter);
web.use((req, res) => {
    res.status(200).json({
        message: "API Gateway is Online 🚀",
    });
});
web.use(errorMiddleware);
