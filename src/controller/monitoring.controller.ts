import { Request, Response, NextFunction } from "express";
import { BackgroundTaskService } from "../service/background-task.service";

export class MonitoringController {
    static async checkQueue(req: Request, res: Response, next: NextFunction) {
        try {
            const stats = await BackgroundTaskService.getStats();
            res.status(200).json({
                data: stats,
            });
        } catch (e) {
            next(e);
        }
    }
}
