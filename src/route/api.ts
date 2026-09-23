import express from "express";
import { loginMiddleware } from "../middleware/login.middleware";
import { UserController } from "../controller/user.controller";
import { AntreanController } from "../controller/antrean.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { OperasiController } from "../controller/operasi.controller";
import { FarmasiController } from "../controller/farmasi.controller";
import { MonitoringController } from "../controller/monitoring.controller";

export const loginRouter = express.Router();
loginRouter.get("/api/mjkn/auth/login", loginMiddleware, UserController.login);

export const apiRouter = express.Router();
apiRouter.post(
    "/api/mjkn/antrean/status",
    authMiddleware,
    AntreanController.statusAntrean,
);
apiRouter.post(
    "/api/mjkn/antrean",
    authMiddleware,
    AntreanController.ambilAntrean,
);
apiRouter.post(
    "/api/mjkn/antrean/sisa",
    authMiddleware,
    AntreanController.sisaAntrean,
);
apiRouter.post(
    "/api/mjkn/antrean/batal",
    authMiddleware,
    AntreanController.batalAntrean,
);
apiRouter.post(
    "/api/mjkn/antrean/check-in",
    authMiddleware,
    AntreanController.checkinAntrean,
);
apiRouter.post(
    "/api/mjkn/operasi/jadwal/pertanggal",
    authMiddleware,
    OperasiController.jadwalOperasiPerTanggal,
);
apiRouter.post(
    "/api/mjkn/operasi/jadwal/perpasien",
    authMiddleware,
    OperasiController.jadwalOperasiPerPasien,
);
apiRouter.post(
    "/api/mjkn/farmasi/antrean",
    authMiddleware,
    FarmasiController.ambilAntrean,
);
apiRouter.post(
    "/api/mjkn/farmasi/antrean/status",
    authMiddleware,
    FarmasiController.statusAntrean,
);
apiRouter.get(
    "/api/mjkn/monitoring/queue",
    authMiddleware,
    MonitoringController.checkQueue,
);
