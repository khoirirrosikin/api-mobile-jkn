import { Request, Response, NextFunction } from "express";
import {
    AmbilAntreanRequest,
    BatalAntreanRequest,
    CheckinAntreanRequest,
    SisaAntreanRequest,
    StatusAntreanRequest,
} from "../model/antrean.model";
import { AntreanService } from "../service/antrean.service";
import { activityLogger, logger } from "../application/logging";

export class AntreanController {
    static async statusAntrean(
        req: Request,
        res: Response,
        next: NextFunction,
    ) {
        try {
            const request: StatusAntreanRequest =
                req.body as StatusAntreanRequest;
            const data = await AntreanService.statusAntrean(request);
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

    static async ambilAntrean(req: Request, res: Response, next: NextFunction) {
        try {
            const request: AmbilAntreanRequest =
                req.body as AmbilAntreanRequest;
            const data = await AntreanService.ambilAntrean(request);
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

    static async sisaAntrean(req: Request, res: Response, next: NextFunction) {
        try {
            const request: SisaAntreanRequest = req.body as SisaAntreanRequest;
            const data = await AntreanService.sisaAntrean(request);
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

    static async batalAntrean(req: Request, res: Response, next: NextFunction) {
        try {
            const request: BatalAntreanRequest =
                req.body as BatalAntreanRequest;
            const data = await AntreanService.batalAntrean(request);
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

    static async checkinAntrean(
        req: Request,
        res: Response,
        next: NextFunction,
    ) {
        try {
            const request: CheckinAntreanRequest =
                req.body as CheckinAntreanRequest;
            const data = await AntreanService.checkinAntrean(request);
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
