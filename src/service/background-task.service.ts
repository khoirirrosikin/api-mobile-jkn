import fastq from "fastq";
import type { queueAsPromised } from "fastq";
import { backgroundTaskLogger, logger } from "../application/logging";
import { prismaClient } from "../application/database";
import { RegistrasiRepository } from "../repository/registrasi.repository";
import { BpjsUtil } from "../utils/bpjs.util";

type TaskType =
    | "TAMBAH_ANTREAN"
    | "BATAL_ANTREAN"
    | "TAMBAH_ANTREAN_FARMASI"
    | "UPDATE_TASK_ID_ANTREAN";

type TaskData = {
    TAMBAH_ANTREAN: {
        kodebooking: string;
    };
    BATAL_ANTREAN: {
        kodebooking: string;
    };
    TAMBAH_ANTREAN_FARMASI: {
        kodebooking: string;
        norawat: string;
        jenisresep: string;
        nomorantrean: number;
        keterangan: string;
    };
    UPDATE_TASK_ID_ANTREAN: {
        kodebooking: string;
        norawat: string;
        taskid: number;
        waktu: number;
        jenisresep?: string;
    };
};

type BackgroundTask = {
    [K in TaskType]: {
        type: K;
        retryCount?: number;
        data: TaskData[K];
    };
}[TaskType];

export class BackgroundTaskService {
    private static handlers: {
        [K in TaskType]: (data: TaskData[K]) => Promise<void>;
    } = {
        TAMBAH_ANTREAN: BackgroundTaskService.tambahAntreanBpjs,
        BATAL_ANTREAN: BackgroundTaskService.batalAntreanBpjs,
        TAMBAH_ANTREAN_FARMASI: BackgroundTaskService.tambahAntreanFarmasi,
        UPDATE_TASK_ID_ANTREAN: BackgroundTaskService.updateWaktuTaskBpjs,
    };

    private static worker = async (task: BackgroundTask): Promise<void> => {
        const MAX_RETRIES = 3;
        const BASE_RETRY_DELAY = 5_000;
        const { type, data, retryCount = 0 } = task;

        const handler = BackgroundTaskService.handlers[type];
        if (!handler) {
            logger.error(
                `[BACKGROUND] Tidak ada handler untuk task type: ${type}`,
            );
            backgroundTaskLogger.error(`Tidak ada handler`, {
                task: type,
                data: data,
                error_message: `Tidak ada handler untuk task type: ${type}`,
            });
            return;
        }

        try {
            backgroundTaskLogger.info(`PROCESSING`, {
                task: type,
                data: data,
                retry_count: `${retryCount}/${MAX_RETRIES}`,
            });

            await (handler as any)(data);

            backgroundTaskLogger.info(`SUCCESS`, {
                task: type,
                data: data,
                retry_count: `${retryCount}/${MAX_RETRIES}`,
            });
        } catch (error) {
            logger.error(
                `[BACKGROUND] Task ${type} gagal untuk no. booking: ${data.kodebooking} | error: ${error instanceof Error ? error.stack : error}`,
            );
            backgroundTaskLogger.error(`FAILED`, {
                task: type,
                data: data,
                retry_count: `${retryCount}/${MAX_RETRIES}`,
                error_message:
                    error instanceof Error ? error.message : String(error),
                stack_trace: error instanceof Error ? error.stack : undefined,
            });

            if (retryCount >= MAX_RETRIES) {
                logger.error(
                    `[BACKGROUND] Task ${type} gagal permanen untuk no. booking: ${data.kodebooking} setelah ${MAX_RETRIES} percobaan.`,
                );
                backgroundTaskLogger.error(`FAILED_PERMANENT`, {
                    task: type,
                    data: data,
                    retry_count: `${retryCount}/${MAX_RETRIES}`,
                    error_message:
                        error instanceof Error ? error.message : String(error),
                    stack_trace:
                        error instanceof Error ? error.stack : undefined,
                });
                return;
            }

            const nextRetry = retryCount + 1;
            const delay = BASE_RETRY_DELAY * nextRetry;

            backgroundTaskLogger.info(`RETRY_PROCESSING`, {
                task: type,
                data: data,
                retry_count: `${nextRetry}/${MAX_RETRIES}`,
            });

            setTimeout(() => {
                BackgroundTaskService.queue.push({
                    ...task,
                    retryCount: nextRetry,
                });
            }, delay);
        }
    };

    public static queue: queueAsPromised<BackgroundTask> = fastq.promise(
        this.worker,
        1,
    );

    private static async tambahAntreanBpjs(data: TaskData["TAMBAH_ANTREAN"]) {
        const registrasiMobileJkn =
            await RegistrasiRepository.findRegistrasiMobileJknByKodeBooking(
                data.kodebooking,
            );

        if (!registrasiMobileJkn) {
            logger.error(
                `[BACKGROUND] Data registrasi mobile jkn tidak ditemukan untuk no. booking: ${data.kodebooking}`,
            );
            backgroundTaskLogger.error(`FAILED_PERMANENT`, {
                task: "TAMBAH_ANTREAN",
                data: data,
                error_message: "Data registrasi mobile jkn tidak ditemukan",
            });
            return;
        }

        const requestData = {
            kodebooking: registrasiMobileJkn.noBooking,
            jenispasien: "JKN",
            nomorkartu: registrasiMobileJkn.noBpjs || "-",
            nik: registrasiMobileJkn.noKtp,
            nohp: registrasiMobileJkn.noHp,
            kodepoli: registrasiMobileJkn.kodePoliBpjs,
            namapoli: registrasiMobileJkn.registrasi.poliklinik.namaPoli,
            pasienbaru: parseInt(registrasiMobileJkn.pasienBaru),
            norm: registrasiMobileJkn.noRekamMedis,
            tanggalperiksa: registrasiMobileJkn.tanggalPeriksa,
            kodedokter: parseInt(registrasiMobileJkn.kodeDokterBpjs),
            namadokter: registrasiMobileJkn.registrasi.dokter.namaDokter,
            jampraktek: registrasiMobileJkn.jamPraktek,
            jeniskunjungan: parseInt(registrasiMobileJkn.jenisKunjungan),
            nomorreferensi: registrasiMobileJkn.nomorReferensi || "",
            nomorantrean: registrasiMobileJkn.nomorAntrean,
            angkaantrean: parseInt(registrasiMobileJkn.angkaAntrean),
            estimasidilayani: parseInt(registrasiMobileJkn.estimasiDilayani),
            sisakuotajkn: registrasiMobileJkn.sisaKuotaJkn,
            kuotajkn: registrasiMobileJkn.kuotaJkn,
            sisakuotanonjkn: registrasiMobileJkn.sisaKuotaNonJkn,
            kuotanonjkn: registrasiMobileJkn.kuotaNonJkn,
            keterangan:
                "Silakan datang 60 menit lebih awal untuk keperluan administrasi.",
        };

        const response = await BpjsUtil.fetchBpjs({
            endpoint: "/antrean/add",
            method: "POST",
            body: JSON.stringify(requestData),
        });

        if (response.code !== 200) {
            throw new Error(
                `BPJS API (add antrean) mengembalikan status non 200: ${response.message}`,
            );
        }

        try {
            await prismaClient.registrasiMobileJkn.update({
                where: {
                    noBooking: data.kodebooking,
                },
                data: {
                    statusKirim: "Sudah",
                },
            });
        } catch (error) {
            logger.error(
                `[BACKGROUND] Gagal update status kirim registrasi mobile jkn untuk no. booking: ${data.kodebooking} | error: ${error}`,
            );
            backgroundTaskLogger.error(`FAILED_UPDATE_STATUS_KIRIM`, {
                task: "TAMBAH_ANTREAN",
                data: data,
                error_message: `Gagal update status kirim registrasi mobile jkn: ${error instanceof Error ? error.message : String(error)}`,
                stack_trace: error instanceof Error ? error.stack : undefined,
            });
            return;
        }
    }

    private static async batalAntreanBpjs(data: TaskData["BATAL_ANTREAN"]) {
        const registrasiMobileJknBatal =
            await prismaClient.registrasiMobileJknBatal.findFirst({
                where: {
                    noBooking: data.kodebooking,
                },
            });

        if (!registrasiMobileJknBatal) {
            logger.error(
                `[BACKGROUND] Data registrasi mobile jkn batal tidak ditemukan untuk no. booking: ${data.kodebooking}`,
            );
            backgroundTaskLogger.error(`FAILED_PERMANENT`, {
                task: "BATAL_ANTREAN",
                data: data,
                error_message:
                    "Data registrasi mobile jkn batal tidak ditemukan",
            });
            return;
        }

        const requestData = {
            kodebooking: registrasiMobileJknBatal.noBooking,
            keterangan: registrasiMobileJknBatal.keterangan,
        };

        const response = await BpjsUtil.fetchBpjs({
            endpoint: "/antrean/batal",
            method: "POST",
            body: JSON.stringify(requestData),
        });

        if (response.code !== 200) {
            throw new Error(
                `BPJS API (batal antrean) mengembalikan status non 200: ${response.message}`,
            );
        }

        BackgroundTaskService.queue.push({
            type: "UPDATE_TASK_ID_ANTREAN",
            data: {
                kodebooking: data.kodebooking,
                norawat: registrasiMobileJknBatal.noRawatBatal,
                taskid: 99,
                waktu: new Date().getTime(),
            },
        });

        try {
            await prismaClient.registrasiMobileJknBatal.update({
                where: {
                    noBooking: data.kodebooking,
                },
                data: {
                    statusKirim: "Sudah",
                },
            });
        } catch (err) {
            logger.error(
                `[BACKGROUND] Gagal update status kirim registrasi mobile jkn batal untuk no. booking: ${data.kodebooking} | error: ${err}`,
            );
            backgroundTaskLogger.error(`FAILED_UPDATE_STATUS_KIRIM`, {
                task: "BATAL_ANTREAN",
                data: data,
                error_message: `Gagal update status kirim registrasi mobile jkn batal: ${err instanceof Error ? err.message : String(err)}`,
                stack_trace: err instanceof Error ? err.stack : undefined,
            });
            return;
        }
    }

    private static async tambahAntreanFarmasi(
        data: TaskData["TAMBAH_ANTREAN_FARMASI"],
    ) {
        const requestData = {
            kodebooking: data.kodebooking,
            jenisresep: data.jenisresep,
            nomorantrean: data.nomorantrean,
            keterangan: data.keterangan,
        };

        const response = await BpjsUtil.fetchBpjs({
            endpoint: "/antrean/farmasi/add",
            method: "POST",
            body: JSON.stringify(requestData),
        });

        if (response.code !== 200) {
            throw new Error(
                `BPJS API (tambah antrean farmasi) mengembalikan status non 200: ${response.message}`,
            );
        }

        BackgroundTaskService.queue.push({
            type: "UPDATE_TASK_ID_ANTREAN",
            data: {
                kodebooking: data.kodebooking,
                norawat: data.norawat,
                taskid: 4,
                waktu: new Date().getTime() - 10 * 60 * 1000,
            },
        });

        BackgroundTaskService.queue.push({
            type: "UPDATE_TASK_ID_ANTREAN",
            data: {
                kodebooking: data.kodebooking,
                norawat: data.norawat,
                taskid: 5,
                waktu: new Date().getTime(),
                jenisresep: data.jenisresep,
            },
        });
    }

    private static async updateWaktuTaskBpjs(
        data: TaskData["UPDATE_TASK_ID_ANTREAN"],
    ) {
        const requestData = {
            kodebooking: data.kodebooking,
            taskid: data.taskid,
            waktu: data.waktu,
            ...(data.taskid === 5 && { jenisresep: data.jenisresep }),
        };

        const response = await BpjsUtil.fetchBpjs({
            endpoint: "/antrean/updatewaktu",
            method: "POST",
            body: JSON.stringify(requestData),
        });

        if (response.code !== 200) {
            throw new Error(
                `BPJS API (update waktu task ${data.taskid}) mengembalikan status non 200: ${response.message}`,
            );
        }

        try {
            await prismaClient.taskIdMobileJkn.create({
                data: {
                    noRawat: data.norawat,
                    taskId: String(data.taskid),
                    waktu: new Date(data.waktu),
                },
            });
        } catch (error) {
            logger.error(
                `[BACKGROUND] Gagal insert task id untuk no. booking: ${data.kodebooking} & no. rawat: ${data.norawat} | error: ${error}`,
            );
            backgroundTaskLogger.error(`FAILED_INSERT_TASK_ID`, {
                task: "UPDATE_TASK_ID_ANTREAN",
                data: data,
                error_message: `Gagal insert task id: ${error instanceof Error ? error.message : String(error)}`,
                stack_trace: error instanceof Error ? error.stack : undefined,
            });
            return;
        }
    }

    public static async getStats() {
        const pendingTasks = this.queue.getQueue().map((task) => ({
            type: task.type,
            data: task.data,
            retry: task.retryCount,
        }));

        const from = new Date();
        from.setHours(from.getHours() - 24);

        let logs: any[] = [];
        try {
            const transport: any = backgroundTaskLogger.transports.find(
                (t) => (t as any).name === "mongodb",
            );

            if (transport && transport.logDb) {
                const collection = transport.logDb.collection(
                    "api_mjkn_background_task_logs",
                );
                logs = await collection
                    .find({
                        timestamp: { $gte: from },
                    })
                    .sort({ timestamp: -1 })
                    .limit(1000)
                    .toArray();
            }
        } catch (error) {
            logger.error(`[BACKGROUND] Gagal mengambil stats logs: ${error}`);
        }

        const stats = {
            success: logs.filter((log) => log.message === "SUCCESS").length,
            failed: logs.filter((log) => log.message === "FAILED").length,
            failed_permanent: logs.filter(
                (log) => log.message === "FAILED_PERMANENT",
            ).length,
            processing: logs.filter((log) => log.message === "PROCESSING")
                .length,
        };

        return {
            stat: {
                pending: this.queue.length(),
                isIdle: this.queue.idle(),
                concurrency: this.queue.concurrency,
                queueSize: this.queue.length(),
            },
            tasks: pendingTasks,
            history: {
                period: "Last 24 Hours",
                summary: stats,
                recent_logs: logs.slice(0, 10).map((log) => ({
                    timestamp: log.timestamp,
                    status: log.message,
                    task: log.meta?.task ?? log.metadata?.task ?? "-",
                    kodebooking:
                        log.meta?.kodebooking ??
                        log.metadata?.kodebooking ??
                        "-",
                    error:
                        log.meta?.error_message ??
                        log.metadata?.error_message ??
                        null,
                })),
            },
        };
    }
}
