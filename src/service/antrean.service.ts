import {
    StatusAntreanResponse,
    AmbilAntreanRequest,
    AmbilAntreanResponse,
    BatalAntreanRequest,
    CheckinAntreanRequest,
    SisaAntreanRequest,
    SisaAntreanResponse,
    StatusAntreanRequest,
} from "../model/antrean.model";
import { WebResponse } from "../model/web.model";
import { Validation } from "../validation/validation";
import { AntreanValidation } from "../validation/antrean.validation";
import { Prisma } from "@prisma/client";
import { ResponseError } from "../error/response.error";
import { prismaClient } from "../application/database";
import { BackgroundTaskService } from "./background-task.service";
import {
    addHours,
    addMinutes,
    format,
    isAfter,
    isBefore,
    startOfDay,
    startOfToday,
} from "date-fns";
import { id } from "date-fns/locale";
import { PoliklinikRepository } from "../repository/poliklinik.repository";
import {
    DokterRepository,
    FindJadwalDokterParams,
} from "../repository/dokter.repository";
import { RegistrasiRepository } from "../repository/registrasi.repository";
import { SuratKontrolRepository } from "../repository/suratkontrol.repository";
import fastq from "fastq";
import type { queueAsPromised } from "fastq";
import { NormalizeDataUtil } from "../utils/normalize-data.util";

export class AntreanService {
    private static worker = async (task: () => Promise<any>) => {
        return await task();
    };

    private static queue: queueAsPromised<any> = fastq.promise(this.worker, 1);

    static async statusAntrean(
        request: StatusAntreanRequest,
    ): Promise<WebResponse<StatusAntreanResponse>> {
        const dataRequest = Validation.validate(
            AntreanValidation.STATUS_ANTREAN,
            request,
        );
        const poliBpjs = await this.getPoliBpjsByKodePoliBpjs(
            dataRequest.kodepoli,
        );

        const dokterBpjs = await this.getDokterBpjsByKodeDokterBpjs(
            `${dataRequest.kodedokter}`,
        );

        const tanggalPeriksa = startOfDay(new Date(dataRequest.tanggalperiksa));
        const tanggalPeriksaFormat = format(tanggalPeriksa, "yyyy-MM-dd");
        const tanggalHariIni = startOfToday();
        if (isBefore(tanggalPeriksa, tanggalHariIni)) {
            throw new ResponseError(
                400,
                "Tanggal periksa tidak boleh sebelum hari ini.",
            );
        }

        const hari = format(tanggalPeriksa, "EEEE", {
            locale: id,
        }).toUpperCase();

        const [jamMulai, jamSelesai] = dataRequest.jampraktek.split("-") ?? [
            "08:00",
            "14:00",
        ];

        const jadwalDokter = await this.getJadwalDokter({
            kodeDokter: dokterBpjs.kodeDokter,
            hariKerja: hari,
            kodePoli: poliBpjs.kodePoli,
            jamMulai: `${jamMulai}:00`,
            jamSelesai: `${jamSelesai}:00`,
        });

        const [totalAntrean, sisaAntrean, antreanDilayani] = await Promise.all([
            RegistrasiRepository.countRegistrasi(
                {
                    kodePoli: poliBpjs.kodePoli,
                    kodeDokter: dokterBpjs.kodeDokter,
                    tanggalPeriksa: tanggalPeriksaFormat,
                },
                false,
            ),
            RegistrasiRepository.countSisaAntrean({
                kodePoli: poliBpjs.kodePoli,
                kodeDokter: dokterBpjs.kodeDokter,
                tanggalPeriksa: tanggalPeriksaFormat,
            }),
            RegistrasiRepository.findAntreanDilayani({
                kodePoli: poliBpjs.kodePoli,
                kodeDokter: dokterBpjs.kodeDokter,
                tanggalPeriksa: tanggalPeriksaFormat,
            }),
        ]);

        const sisaKuotaJkn = jadwalDokter.kuota - totalAntrean;
        const sisaKuotaNonJkn = jadwalDokter.kuota - totalAntrean;
        const kodeAntrean = poliBpjs.kodePoliBpjs ?? poliBpjs.kodePoli;
        const antreanPanggil =
            antreanDilayani?.registrasi?.noRegistrasi ?? "001";

        const response: WebResponse<StatusAntreanResponse> = {
            response: {
                namapoli: poliBpjs.poliklinik.namaPoli,
                namadokter: dokterBpjs.dokter.namaDokter,
                totalantrean: totalAntrean,
                sisaantrean: sisaAntrean,
                antreanpanggil:
                    totalAntrean > 0 ? `${kodeAntrean}-${antreanPanggil}` : "-",
                sisakuotajkn: sisaKuotaJkn < 0 ? 0 : sisaKuotaJkn,
                kuotajkn: jadwalDokter.kuota,
                sisakuotanonjkn: sisaKuotaNonJkn < 0 ? 0 : sisaKuotaNonJkn,
                kuotanonjkn: jadwalDokter.kuota,
                keterangan:
                    "Silakan datang 60 menit lebih awal untuk keperluan administrasi.",
            },
            metadata: {
                message: "OK",
                code: 200,
            },
        };

        return response;
    }

    static async ambilAntrean(
        request: AmbilAntreanRequest,
    ): Promise<WebResponse<AmbilAntreanResponse | ResponseError>> {
        const dataRequest = Validation.validate(
            AntreanValidation.AMBIL_ANTREAN,
            request,
        );

        const pasien = await prismaClient.pasien.findFirst({
            where: {
                noRekamMedis: dataRequest.norm,
            },
        });
        if (!pasien) {
            throw new ResponseError(
                400,
                "Kunjungan pertama wajib daftar di loket pendaftaran.",
            );
        }

        const tanggalPeriksa = startOfDay(new Date(dataRequest.tanggalperiksa));
        const tanggalPeriksaFormat = format(tanggalPeriksa, "yyyy-MM-dd");
        const tanggalHariIni = startOfToday();
        if (isBefore(tanggalPeriksa, tanggalHariIni)) {
            throw new ResponseError(
                400,
                "Tanggal periksa tidak boleh sebelum hari ini.",
            );
        }

        const suratKontrol = await SuratKontrolRepository.findByNoSuratKontrol(
            dataRequest.nomorreferensi,
        );
        if (
            dataRequest.jeniskunjungan === 3 &&
            suratKontrol &&
            suratKontrol.tanggalRencanaKontrol !== tanggalPeriksaFormat
        ) {
            throw new ResponseError(
                400,
                "Tanggal kunjungan tidak sesuai tanggal kontrol.",
            );
        }

        const sep = await SuratKontrolRepository.countSepByNoSuratKontrol(
            dataRequest.nomorreferensi,
        );
        if (sep > 0) {
            throw new ResponseError(
                409,
                "Gagal mengambil antrean. SEP sudah terbit.",
            );
        }

        const poliBpjs = await this.getPoliBpjsByKodePoliBpjs(
            dataRequest.kodepoli,
        );

        const dokterBpjs = await this.getDokterBpjsByKodeDokterBpjs(
            `${dataRequest.kodedokter}`,
        );

        const hari = format(tanggalPeriksa, "EEEE", {
            locale: id,
        }).toUpperCase();

        const [jamMulai, jamSelesai] = dataRequest.jampraktek.split("-");
        const jadwalDokter = await this.getJadwalDokter({
            kodeDokter: dokterBpjs.kodeDokter,
            hariKerja: hari,
            kodePoli: poliBpjs.kodePoli,
            jamMulai: `${jamMulai}:00`,
            jamSelesai: `${jamSelesai}:00`,
        });
        try {
            return await this.queue.push(async () => {
                const totalAntrean = await RegistrasiRepository.countRegistrasi(
                    {
                        kodePoli: poliBpjs.kodePoli,
                        kodeDokter: dokterBpjs.kodeDokter,
                        tanggalPeriksa: tanggalPeriksaFormat,
                    },
                );
                if (totalAntrean >= jadwalDokter.kuota) {
                    throw new ResponseError(
                        406,
                        "Gagal mengambil antrean. Kuota penuh.",
                    );
                }

                const sisaKuotaJkn = jadwalDokter.kuota - totalAntrean - 1;
                const sisaKuotaNonJkn = jadwalDokter.kuota - totalAntrean - 1;

                const registrasiPasien =
                    await RegistrasiRepository.findRegistrasiWithPoli(
                        pasien.noRekamMedis,
                        tanggalPeriksaFormat,
                    );
                if (registrasiPasien) {
                    const poliPasienTerdaftar = NormalizeDataUtil.normalizePoli(
                        registrasiPasien.poliklinik.namaPoli,
                    );
                    const nomorAntreanTerdaftar = `${registrasiPasien.poliklinik.poliBpjs?.kodePoliBpjs ?? registrasiPasien.kodePoli}-${registrasiPasien.noRegistrasi}`;

                    throw new ResponseError(
                        409,
                        `Gagal mengambil antrean. Sudah terdaftar di Poli ${poliPasienTerdaftar} (No. ${nomorAntreanTerdaftar}).`,
                    );
                }

                const [lastNomorRawat, lastNomorRegistrasi, lastKodeBooking] =
                    await Promise.all([
                        RegistrasiRepository.getLastNoRawat(
                            tanggalPeriksaFormat,
                        ),
                        RegistrasiRepository.getLastNoRegistrasi({
                            tanggalPeriksa: tanggalPeriksaFormat,
                            kodePoli: poliBpjs.kodePoli,
                            kodeDokter: dokterBpjs.kodeDokter,
                        }),
                        RegistrasiRepository.getLastNoBookingMobileJkn(
                            tanggalPeriksaFormat,
                        ),
                    ]);

                const nextNoRawat =
                    Number(lastNomorRawat?.noRawat.slice(-6) ?? 0) + 1;
                const noRawat = `${tanggalPeriksaFormat.replaceAll("-", "/")}/${String(nextNoRawat).padStart(6, "0")}`;

                const nextNoRegistrasi =
                    Number(lastNomorRegistrasi?.noRegistrasi.slice(-3) ?? 0) +
                    1;
                const noRegistrasi = `${String(nextNoRegistrasi).padStart(3, "0")}`;

                const nextKodeBooking =
                    Number(lastKodeBooking?.noBooking.slice(-6) ?? 0) + 1;
                const kodeBooking = `${tanggalPeriksaFormat.replaceAll("-", "")}${String(nextKodeBooking).padStart(6, "0")}`;

                const nomorAntrean = `${poliBpjs.kodePoliBpjs}-${noRegistrasi}`;

                const waktuMulaiAntrean = NormalizeDataUtil.setTimeOnDate(
                    tanggalPeriksaFormat,
                    jamMulai!,
                );
                const waktuSelesaiAntrean = NormalizeDataUtil.setTimeOnDate(
                    tanggalPeriksaFormat,
                    jamSelesai!,
                );
                const waktuTunggu = (nextNoRegistrasi - 1) * 10;
                const jamRegistrasi = addMinutes(
                    addHours(tanggalPeriksa, 7),
                    waktuTunggu,
                );
                if (isAfter(jamRegistrasi, waktuSelesaiAntrean)) {
                    throw new ResponseError(
                        400,
                        "Gagal mengambil antrean. Kuota penuh.",
                    );
                }

                const jamDilayani = addMinutes(
                    waktuMulaiAntrean,
                    waktuTunggu,
                ).getTime();

                const estimasiDilayani =
                    jamDilayani > waktuSelesaiAntrean.getTime()
                        ? waktuSelesaiAntrean.getTime() - 15 * 60 * 1000
                        : jamDilayani;

                const umur = NormalizeDataUtil.hitungUmur(
                    tanggalPeriksaFormat,
                    pasien.tanggalLahir,
                );
                await prismaClient.$transaction(
                    async (tx: Prisma.TransactionClient) => {
                        await tx.registrasi.create({
                            data: {
                                noRawat: noRawat,
                                noRegistrasi: noRegistrasi,
                                noRekamMedis: dataRequest.norm,
                                tanggalRegistrasi: tanggalPeriksaFormat,
                                jamRegistrasi: format(
                                    jamRegistrasi,
                                    "HH:mm:ss",
                                ),
                                kodePoli: poliBpjs.kodePoli,
                                kodeDokter: dokterBpjs.kodeDokter,
                                kodePenjamin: "BPJ",
                                penanggungJawab: pasien.namaPasien,
                                alamatPenanggungJawab: pasien.alamat,
                                hubunganPenanggungJawab: "Pasien",
                                biayaRegistrasi: 0,
                                statusRegistrasi: "Belum",
                                statusDaftar: "Lama",
                                statusPoli: "Lama",
                                statusLanjut: "Ralan",
                                umurDaftar: umur.umur,
                                statusUmur: umur.status,
                                statusBayar: "Belum Bayar",
                            },
                        });

                        await RegistrasiRepository.saveRegistrasiMobileJkn(tx, {
                            noBooking: kodeBooking,
                            noRawat,
                            noKtp: dataRequest.nik,
                            noBpjs: dataRequest.nomorkartu,
                            noHp: dataRequest.nohp,
                            kodePoliBpjs: dataRequest.kodepoli,
                            pasienBaru: "0",
                            noRekamMedis: pasien.noRekamMedis,
                            tanggalPeriksa: tanggalPeriksaFormat,
                            kodeDokterBpjs: String(dataRequest.kodedokter),
                            jamPraktek: dataRequest.jampraktek,
                            jenisKunjungan: String(dataRequest.jeniskunjungan),
                            nomorReferensi: dataRequest.nomorreferensi,
                            nomorAntrean,
                            angkaAntrean: noRegistrasi,
                            estimasiDilayani: String(estimasiDilayani),
                            kuotaJkn: jadwalDokter.kuota,
                            sisaKuotaJkn: sisaKuotaJkn < 0 ? 0 : sisaKuotaJkn,
                            kuotaNonJkn: jadwalDokter.kuota,
                            sisaKuotaNonJkn:
                                sisaKuotaNonJkn < 0 ? 0 : sisaKuotaNonJkn,
                            status: "Belum",
                            validasi: "0000-00-00 00:00:00",
                            statusKirim: "Belum",
                        });
                    },
                );

                BackgroundTaskService.queue.push({
                    type: "TAMBAH_ANTREAN",
                    data: {
                        kodebooking: kodeBooking,
                    },
                });

                const response: WebResponse<AmbilAntreanResponse> = {
                    response: {
                        nomorantrean: nomorAntrean,
                        angkaantrean: noRegistrasi,
                        kodebooking: kodeBooking,
                        norm: pasien.noRekamMedis,
                        namapoli: poliBpjs.poliklinik.namaPoli,
                        namadokter: dokterBpjs.dokter.namaDokter,
                        estimasidilayani: estimasiDilayani,
                        sisakuotajkn: sisaKuotaJkn < 0 ? 0 : sisaKuotaJkn,
                        kuotajkn: jadwalDokter.kuota,
                        sisakuotanonjkn:
                            sisaKuotaNonJkn < 0 ? 0 : sisaKuotaNonJkn,
                        kuotanonjkn: jadwalDokter.kuota,
                        keterangan:
                            "Silakan datang 60 menit lebih awal untuk keperluan administrasi.",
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

            throw new Error("Gagal mengambil antrean. Coba lagi.");
        }
    }

    static async sisaAntrean(
        request: SisaAntreanRequest,
    ): Promise<WebResponse<SisaAntreanResponse>> {
        const dataRequest = Validation.validate(
            AntreanValidation.SISA_ANTREAN,
            request,
        );
        const registrasiPasienMobileJkn =
            await this.getRegistrasiPasienMobileJkn(dataRequest.kodebooking);

        const poliBpjs = await this.getPoliBpjsByKodePoliBpjs(
            registrasiPasienMobileJkn.kodePoliBpjs,
        );

        const dokterBpjs = await this.getDokterBpjsByKodeDokterBpjs(
            registrasiPasienMobileJkn.kodeDokterBpjs,
        );

        const [sisaAntrean, antreanDilayani] = await Promise.all([
            RegistrasiRepository.countSisaAntrean({
                kodePoli: poliBpjs.kodePoli,
                kodeDokter: dokterBpjs.kodeDokter,
                tanggalPeriksa: registrasiPasienMobileJkn.tanggalPeriksa,
            }),
            RegistrasiRepository.findAntreanDilayani({
                kodePoli: poliBpjs.kodePoli,
                kodeDokter: dokterBpjs.kodeDokter,
                tanggalPeriksa: registrasiPasienMobileJkn.tanggalPeriksa,
            }),
        ]);

        const antreanPanggil =
            antreanDilayani?.registrasi?.noRegistrasi ?? "001";

        const response: WebResponse<SisaAntreanResponse> = {
            response: {
                nomorantrean: registrasiPasienMobileJkn.nomorAntrean,
                namapoli: poliBpjs.poliklinik.namaPoli,
                namadokter: dokterBpjs.dokter.namaDokter,
                sisaantrean: sisaAntrean,
                antreanpanggil: `${poliBpjs?.kodePoliBpjs ?? poliBpjs.kodePoli}-${antreanPanggil}`,
                waktutunggu: Math.max(sisaAntrean - 1, 0) * 10 * 60 * 1000,
                keterangan: "Waktu tunggu bisa lebih lama dari estimasi.",
            },
            metadata: {
                message: "OK",
                code: 200,
            },
        };

        return response;
    }

    static async batalAntrean(request: BatalAntreanRequest) {
        const dataRequest = Validation.validate(
            AntreanValidation.BATAL_ANTREAN,
            request,
        );

        const registrasiPasienMobileJkn =
            await this.getRegistrasiPasienMobileJkn(dataRequest.kodebooking);
        if (
            registrasiPasienMobileJkn.status === "Batal" ||
            registrasiPasienMobileJkn.status === "Gagal"
        ) {
            throw new ResponseError(
                409,
                "Gagal membatalkan antrean. Status sudah dibatalkan.",
            );
        }

        if (registrasiPasienMobileJkn.status === "Checkin") {
            throw new ResponseError(
                409,
                "Gagal membatalkan antrean. Status sudah checkin.",
            );
        }

        const tanggalPeriksa = startOfDay(
            new Date(registrasiPasienMobileJkn.tanggalPeriksa),
        );
        const tanggalPeriksaFormat = format(tanggalPeriksa, "yyyy-MM-dd");
        const tanggalHariIni = startOfToday();
        if (isBefore(tanggalPeriksa, tanggalHariIni)) {
            throw new ResponseError(
                409,
                "Gagal membatalkan antrean. Tanggal antrean sudah lewat.",
            );
        }

        const antreanDilayani =
            await RegistrasiRepository.findStatusPasienSudahDilayani({
                noRawat: registrasiPasienMobileJkn.noRawat,
                kodePoli: registrasiPasienMobileJkn.registrasi.kodePoli,
                kodeDokter: registrasiPasienMobileJkn.registrasi.kodeDokter,
                tanggalPeriksa: tanggalPeriksaFormat,
            });
        if (antreanDilayani) {
            throw new ResponseError(
                409,
                "Gagal membatalkan antrean. Status sudah dilayani.",
            );
        }

        try {
            await prismaClient.$transaction(
                async (tx: Prisma.TransactionClient) => {
                    const tanggalBatal = format(
                        new Date(),
                        "yyyy-MM-dd HH:mm:ss",
                    );
                    await tx.registrasiMobileJkn.update({
                        where: {
                            noBooking: dataRequest.kodebooking,
                        },
                        data: {
                            status: "Batal",
                            validasi: tanggalBatal,
                        },
                    });

                    await tx.registrasiMobileJknBatal.create({
                        data: {
                            noBooking: dataRequest.kodebooking,
                            noRekamMedis:
                                registrasiPasienMobileJkn.noRekamMedis,
                            noRawatBatal: registrasiPasienMobileJkn.noRawat,
                            nomorReferensi:
                                registrasiPasienMobileJkn.nomorReferensi,
                            tanggalBatal: tanggalBatal,
                            keterangan: dataRequest.keterangan,
                            statusKirim: "Belum",
                        },
                    });

                    await tx.registrasi.update({
                        where: {
                            noRawat: registrasiPasienMobileJkn.noRawat,
                            noRekamMedis:
                                registrasiPasienMobileJkn.noRekamMedis,
                        },
                        data: {
                            statusRegistrasi: "Batal",
                        },
                    });
                },
            );

            BackgroundTaskService.queue.push({
                type: "BATAL_ANTREAN",
                data: {
                    kodebooking: dataRequest.kodebooking,
                },
            });

            const response: WebResponse = {
                metadata: {
                    message: "OK",
                    code: 200,
                },
            };
            return response;
        } catch (err) {
            if (err instanceof ResponseError) {
                throw err;
            }
            throw new Error("Gagal membatalkan antrean. Coba lagi.");
        }
    }

    static async checkinAntrean(request: CheckinAntreanRequest) {
        const dataRequest = Validation.validate(
            AntreanValidation.CHECKIN_ANTREAN,
            request,
        );

        const registrasiPasienMobileJkn =
            await this.getRegistrasiPasienMobileJkn(dataRequest.kodebooking);
        if (
            registrasiPasienMobileJkn.status === "Batal" ||
            registrasiPasienMobileJkn.status === "Gagal"
        ) {
            throw new ResponseError(
                409,
                "Gagal checkin antrean. Status sudah dibatalkan.",
            );
        }

        if (registrasiPasienMobileJkn.status === "Checkin") {
            throw new ResponseError(
                409,
                "Gagal checkin antrean. Status sudah checkin.",
            );
        }

        const waktuCheckin = format(
            new Date(dataRequest.waktu),
            "yyyy-MM-dd HH:mm:ss",
        );
        const tanggalCheckin = format(waktuCheckin, "yyyy-MM-dd");
        const tanggalPeriksa = format(
            new Date(registrasiPasienMobileJkn.tanggalPeriksa),
            "yyyy-MM-dd",
        );
        if (tanggalCheckin !== tanggalPeriksa) {
            throw new ResponseError(
                400,
                "Gagal checkin antrean. Tanggal checkin tidak sama dengan tanggal periksa.",
            );
        }

        const jamPraktekSelesai =
            registrasiPasienMobileJkn.jamPraktek.split("-")[1] ?? "14:00";
        const waktuPraktekSelesai = format(
            new Date(`${tanggalPeriksa} ${jamPraktekSelesai}:00`),
            "yyyy-MM-dd HH:mm:ss",
        );

        if (waktuCheckin > waktuPraktekSelesai) {
            throw new ResponseError(
                400,
                "Gagal checkin antrean. Jam checkin sudah lewat.",
            );
        }

        try {
            await prismaClient.$transaction(
                async (tx: Prisma.TransactionClient) => {
                    await tx.registrasiMobileJkn.update({
                        where: {
                            noBooking: dataRequest.kodebooking,
                        },
                        data: {
                            status: "Checkin",
                            validasi: waktuCheckin,
                        },
                    });
                },
            );

            BackgroundTaskService.queue.push({
                type: "UPDATE_TASK_ID_ANTREAN",
                data: {
                    kodebooking: dataRequest.kodebooking,
                    norawat: registrasiPasienMobileJkn.noRawat,
                    taskid: 3,
                    waktu: new Date().getTime(),
                },
            });

            const response: WebResponse = {
                metadata: {
                    message: "OK",
                    code: 200,
                },
            };
            return response;
        } catch (err) {
            throw new Error("Gagal checkin antrean. Coba lagi.");
        }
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

    private static async getPoliBpjsByKodePoliBpjs(kodePoliBpjs: string) {
        const poliBpjs =
            await PoliklinikRepository.findPoliBpjsByKodePoliBpjs(kodePoliBpjs);
        if (!poliBpjs) {
            throw new ResponseError(404, "Poli tidak ditemukan.");
        }

        return poliBpjs;
    }

    private static async getDokterBpjsByKodeDokterBpjs(kodeDokterBpjs: string) {
        const dokterBpjs =
            await DokterRepository.findDokterBpjsByKodeDokterBpjs(
                kodeDokterBpjs,
            );
        if (!dokterBpjs) {
            throw new ResponseError(404, "Dokter tidak ditemukan.");
        }

        return dokterBpjs;
    }

    private static async getJadwalDokter(
        findJadwalDokterParams: FindJadwalDokterParams,
    ) {
        const jadwalDokter = await DokterRepository.findJadwalDokter(
            findJadwalDokterParams,
        );
        if (!jadwalDokter) {
            throw new ResponseError(404, "Jadwal dokter tidak tersedia.");
        }

        return jadwalDokter;
    }
}
