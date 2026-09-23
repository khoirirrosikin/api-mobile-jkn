import { NextFunction, Request, Response } from "express";
import { OperasiService } from "../service/operasi.service";
import { JadwalOperasiPerTanggalRequest, JadwalOperasiPerPasienRequest } from "../model/operasi.model";
import { activityLogger } from "../application/logging";

export class OperasiController {
    static async jadwalOperasiPerTanggal(req: Request, res: Response, next: NextFunction) {
        try {
            const request: JadwalOperasiPerTanggalRequest = req.body as JadwalOperasiPerTanggalRequest;
            const data = await OperasiService.jadwalOperasiPerTanggal(request);
            activityLogger.info("SUCCESS", {
                url: req.originalUrl,
                request: request,
                response: data.metadata,
                ip_address: req.ip,
                user_agent: req.get("User-Agent"),
            });
            res.status(200).json(data);
        } catch (e) {
            next(e);
        }
    }

    static async jadwalOperasiPerPasien(req: Request, res: Response, next: NextFunction) {
        try {
            const request: JadwalOperasiPerPasienRequest = req.body as JadwalOperasiPerPasienRequest;
            const data = await OperasiService.jadwalOperasiPerPasien(request);
            activityLogger.info("SUCCESS", {
                url: req.originalUrl,
                request: request,
                response: data.metadata,
                ip_address: req.ip,
                user_agent: req.get("User-Agent"),
            });
            res.status(200).json(data);
        } catch (e) {
            next(e);
        }
    }
}