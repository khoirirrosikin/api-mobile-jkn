import { NextFunction, Request, Response } from "express";
import { AntreanFarmasiRequest } from "../model/farmasi.model";
import { FarmasiService } from "../service/farmasi.service";
import { activityLogger } from "../application/logging";

export class FarmasiController {
    static async ambilAntrean(req: Request, res: Response, next: NextFunction) {
        try {
            const request: AntreanFarmasiRequest =
                req.body as AntreanFarmasiRequest;
            const data = await FarmasiService.ambilAntrean(request);
            activityLogger.info("SUCCESS", {
                url: req.originalUrl,
                request: request,
                response: data,
                ip_address: req.ip,
                user_agent: req.get("User-Agent"),
            });
            res.status(200).json(data);
        } catch (e) {
            next(e);
        }
    }

    static async statusAntrean(
        req: Request,
        res: Response,
        next: NextFunction,
    ) {
        try {
            const request: AntreanFarmasiRequest =
                req.body as AntreanFarmasiRequest;
            const data = await FarmasiService.statusAntrean(request);
            activityLogger.info("SUCCESS", {
                url: req.originalUrl,
                request: request,
                response: data,
                ip_address: req.ip,
                user_agent: req.get("User-Agent"),
            });
            res.status(200).json(data);
        } catch (e) {
            next(e);
        }
    }
}
