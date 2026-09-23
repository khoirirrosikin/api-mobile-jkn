import {
    AmbilAntreanFarmasiResponse,
    AntreanFarmasiRequest,
    StatusAntreanFarmasiResponse,
} from "../model/farmasi.model";
import { WebResponse } from "../model/web.model";
import { Validation } from "../validation/validation";
import { FarmasiValidation } from "../validation/farmasi.validation";
import { RegistrasiRepository } from "../repository/registrasi.repository";
import { ResponseError } from "../error/response.error";
import { prismaClient } from "../application/database";
import { ResepRepository } from "../repository/resep.repository";
import fastq from "fastq";
import type { queueAsPromised } from "fastq";
import { format } from "date-fns";
import { BackgroundTaskService } from "./background-task.service";
import { Prisma } from "@prisma/client";

export class FarmasiService {
    private static worker = async (task: () => Promise<any>) => {
        return await task();
    };

    private static queue: queueAsPromised<any> = fastq.promise(this.worker, 1);

    static async ambilAntrean(
        request: AntreanFarmasiRequest,
    ): Promise<WebResponse<AmbilAntreanFarmasiResponse>> {
        const dataRequest = Validation.validate(
            FarmasiValidation.ANTREAN,
            request,
        );
        const tanggalHariIni = format(new Date(), "yyyy-MM-dd");
        const registrasiPasienMobileJkn =
            await this.getRegistrasiPasienMobileJkn(dataRequest.kodebooking);
        if (registrasiPasienMobileJkn.tanggalPeriksa !== tanggalHariIni) {
            throw new ResponseError(
                400,
                "Tanggal antrean tidak sesuai dengan hari ini.",
            );
        }

        const pasien = await prismaClient.pasien.findFirst({
            where: {
                noRekamMedis: registrasiPasienMobileJkn.noRekamMedis,
            },
        });
        if (!pasien) {
            throw new ResponseError(404, "Pasien tidak ditemukan.");
        }

        const resepObatRacikan = await ResepRepository.countResepObatRacikan(
            registrasiPasienMobileJkn.noRawat,
        );
        const jenisResep = resepObatRacikan > 0 ? "Racikan" : "Non Racikan";
        const keterangan =
            jenisResep === "Racikan"
                ? "Resep racikan membutuhkan waktu lebih lama."
                : "Antrean sedang diproses. Mohon menunggu.";

        try {
            return await this.queue.push(async () => {
                const antrean = await prismaClient.antreanFarmasi.findFirst({
                    where: {
                        noRekamMedis: pasien.noRekamMedis,
                        tanggalAntrean: tanggalHariIni,
                    },
                });
                if (antrean) {
                    throw new ResponseError(
                        409,
                        `Gagal mengambil antrean farmasi. Sudah terdaftar dengan No. Antrean ${antrean.noAntrean?.replace("F-", "")}.`,
                    );
                }

                const totalAntrean =
                    await ResepRepository.countAntreanFarmasi(tanggalHariIni);
                const nomorAntrean = totalAntrean + 1;

                await prismaClient.$transaction(
                    async (tx: Prisma.TransactionClient) => {
                        await tx.antreanFarmasi.create({
                            data: {
                                noAntrean: `F-${nomorAntrean}`,
                                noRekamMedis: pasien.noRekamMedis,
                                namaPasien: pasien.namaPasien,
                                statusAntrean: "DAFTAR",
                                tanggalAntrean: tanggalHariIni,
                                keterangan: "-",
                                kategori: "DITUNGGU",
                            },
                        });
                    },
                );

                BackgroundTaskService.queue.push({
                    type: "TAMBAH_ANTREAN_FARMASI",
                    data: {
                        kodebooking: dataRequest.kodebooking,
                        norawat: registrasiPasienMobileJkn.noRawat,
                        jenisresep: jenisResep,
                        nomorantrean: nomorAntrean,
                        keterangan: keterangan,
                    },
                });

                const response: WebResponse<AmbilAntreanFarmasiResponse> = {
                    response: {
                        jenisresep: jenisResep,
                        nomorantrean: nomorAntrean,
                        keterangan: keterangan,
                    },
                    metadata: {
                        message: "OK",
                        code: 201,
                    },
                };
                return response;
            });
        } catch (err: any) {
            if (err instanceof ResponseError) {
                throw err;
            }
            throw new Error("Gagal mengambil antrean farmasi. Coba lagi.");
        }
    }

    static async statusAntrean(
        request: AntreanFarmasiRequest,
    ): Promise<WebResponse<StatusAntreanFarmasiResponse>> {
        const dataRequest = Validation.validate(
            FarmasiValidation.ANTREAN,
            request,
        );
        const tanggalHariIni = format(new Date(), "yyyy-MM-dd");
        const registrasiPasienMobileJkn =
            await this.getRegistrasiPasienMobileJkn(dataRequest.kodebooking);
        if (registrasiPasienMobileJkn.tanggalPeriksa !== tanggalHariIni) {
            throw new ResponseError(
                400,
                "Tanggal antrean tidak sesuai dengan hari ini.",
            );
        }

        const pasien = await prismaClient.pasien.findFirst({
            where: {
                noRekamMedis: registrasiPasienMobileJkn.noRekamMedis,
            },
        });
        if (!pasien) {
            throw new ResponseError(404, "Pasien tidak ditemukan.");
        }

        const resepObatRacikan = await ResepRepository.countResepObatRacikan(
            registrasiPasienMobileJkn.noRawat,
        );
        const jenisResep = resepObatRacikan > 0 ? "Racikan" : "Non Racikan";
        const keterangan =
            jenisResep === "Racikan"
                ? "Resep racikan membutuhkan waktu lebih lama."
                : "Antrean sedang diproses. Mohon menunggu.";

        const totalAntrean =
            await ResepRepository.countAntreanFarmasi(tanggalHariIni);
        const sisaAntrean =
            await ResepRepository.countSisaAntreanFarmasi(tanggalHariIni);
        const lastAntreanFarmasiOnProcess =
            await ResepRepository.lastAntreanFarmasiOnProcess(tanggalHariIni);
        const antreanPanggil = lastAntreanFarmasiOnProcess?.noAntrean
            ? Number(lastAntreanFarmasiOnProcess.noAntrean.replace("F-", ""))
            : 0;

        const response: WebResponse<StatusAntreanFarmasiResponse> = {
            response: {
                jenisresep: jenisResep,
                totalantrean: totalAntrean,
                sisaantrean: sisaAntrean,
                antreanpanggil: antreanPanggil,
                keterangan: keterangan,
            },
            metadata: {
                message: "OK",
                code: 200,
            },
        };

        return response;
    }

    private static async getRegistrasiPasienMobileJkn(kodeBooking: string) {
        const registrasiPasienMobileJkn =
            await RegistrasiRepository.findRegistrasiMobileJknByKodeBooking(
                kodeBooking,
            );
        if (!registrasiPasienMobileJkn) {
            throw new ResponseError(404, "Antrean tidak ditemukan.");
        }
        return registrasiPasienMobileJkn;
    }
}
