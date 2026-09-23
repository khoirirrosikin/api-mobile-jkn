import { Prisma } from "@prisma/client";
import { prismaClient } from "../application/database";

interface ParamsGetRegistrasi {
    kodePoli: string;
    kodeDokter: string;
    tanggalPeriksa: string;
}

interface ParamsGetStatusPasienSudahDilayani extends ParamsGetRegistrasi {
    noRawat: string;
}

interface DataRegistrasiMobileJkn {
    noBooking: string;
    noRawat: string;
    noKtp: string;
    noBpjs: string;
    noHp: string;
    kodePoliBpjs: string;
    pasienBaru: string;
    noRekamMedis: string;
    tanggalPeriksa: string;
    kodeDokterBpjs: string;
    jamPraktek: string;
    jenisKunjungan: string;
    nomorReferensi: string;
    nomorAntrean: string;
    angkaAntrean: string;
    estimasiDilayani: string;
    kuotaJkn: number;
    sisaKuotaJkn: number;
    kuotaNonJkn: number;
    sisaKuotaNonJkn: number;
    status: string;
    validasi: string;
    statusKirim: string;
}

export class RegistrasiRepository {
    static async findRegistrasiWithPoli(
        noRekamMedis: string,
        tanggalPeriksa: string,
    ) {
        return prismaClient.registrasi.findFirst({
            select: {
                noRawat: true,
                noRegistrasi: true,
                tanggalRegistrasi: true,
                kodePoli: true,
                poliklinik: {
                    select: {
                        namaPoli: true,
                        poliBpjs: {
                            select: {
                                kodePoliBpjs: true,
                            },
                        },
                    },
                },
            },
            where: {
                noRekamMedis: noRekamMedis,
                tanggalRegistrasi: tanggalPeriksa,
                kodePenjamin: "BPJ",
                statusRegistrasi: {
                    not: "Batal",
                },
            },
        });
    }

    static async getRegistrasiByNoRawat(noRawat: string) {
        return prismaClient.registrasi.findFirst({
            where: {
                noRawat: noRawat,
                statusRegistrasi: {
                    not: "Batal",
                },
            },
        });
    }

    static async countRegistrasi(
        params: ParamsGetRegistrasi,
        belumPeriksa: boolean = false,
    ) {
        return prismaClient.registrasi.count({
            where: {
                kodePoli: params.kodePoli,
                kodeDokter: params.kodeDokter,
                tanggalRegistrasi: params.tanggalPeriksa,
                statusRegistrasi: belumPeriksa
                    ? "Belum"
                    : {
                          not: "Batal",
                      },
            },
        });
    }

    static async countSisaAntrean(params: ParamsGetRegistrasi) {
        return prismaClient.registrasi.count({
            where: {
                kodePoli: params.kodePoli,
                kodeDokter: params.kodeDokter,
                tanggalRegistrasi: params.tanggalPeriksa,
                statusRegistrasi: {
                    not: "Batal",
                },
                pemeriksaan: {
                    none: {},
                },
            },
        });
    }

    static async findStatusPasienSudahDilayani(
        params: ParamsGetStatusPasienSudahDilayani,
    ) {
        return prismaClient.pemeriksaan.findFirst({
            select: {
                noRawat: true,
            },
            where: {
                noRawat: params.noRawat,
                registrasi: {
                    kodePoli: params.kodePoli,
                    kodeDokter: params.kodeDokter,
                    tanggalRegistrasi: params.tanggalPeriksa,
                    statusRegistrasi: {
                        not: "Batal",
                    },
                },
            },
        });
    }

    static async findAntreanDilayani(params: ParamsGetRegistrasi) {
        return prismaClient.pemeriksaan.findFirst({
            select: {
                noRawat: true,
                registrasi: {
                    select: {
                        noRegistrasi: true,
                    },
                },
            },
            where: {
                registrasi: {
                    kodePoli: params.kodePoli,
                    kodeDokter: params.kodeDokter,
                    tanggalRegistrasi: params.tanggalPeriksa,
                    statusRegistrasi: {
                        not: "Batal",
                    },
                },
            },
            orderBy: [
                { tanggalPemeriksaan: "desc" },
                { jamPemeriksaan: "desc" },
            ],
        });
    }

    static async getLastNoRawat(tanggalRegistrasi: string) {
        return prismaClient.registrasi.findFirst({
            select: {
                noRawat: true,
            },
            where: {
                tanggalRegistrasi: tanggalRegistrasi,
            },
            orderBy: {
                noRawat: "desc",
            },
        });
    }

    static async getLastNoRegistrasi(params: ParamsGetRegistrasi) {
        return prismaClient.registrasi.findFirst({
            select: {
                noRegistrasi: true,
            },
            where: {
                tanggalRegistrasi: params.tanggalPeriksa,
                kodePoli: params.kodePoli,
                statusRegistrasi: {
                    not: "Batal",
                },
            },
            orderBy: {
                noRegistrasi: "desc",
            },
        });
    }

    static async countRegistrasiMobileJkn(
        params: ParamsGetRegistrasi,
        belumPeriksa: boolean = false,
    ) {
        return prismaClient.registrasiMobileJkn.count({
            where: {
                kodePoliBpjs: params.kodePoli,
                kodeDokterBpjs: params.kodeDokter,
                tanggalPeriksa: params.tanggalPeriksa,
                status: {
                    not: "Batal",
                },
                registrasi: {
                    statusRegistrasi: belumPeriksa
                        ? "Belum"
                        : {
                              not: "Batal",
                          },
                },
            },
        });
    }

    static async getLastNoBookingMobileJkn(tanggalPeriksa: string) {
        return prismaClient.registrasiMobileJkn.findFirst({
            select: {
                noBooking: true,
            },
            where: {
                tanggalPeriksa: tanggalPeriksa,
            },
            orderBy: {
                noBooking: "desc",
            },
        });
    }

    static async findRegistrasiMobileJknByKodeBooking(kodeBooking: string) {
        return prismaClient.registrasiMobileJkn.findFirst({
            select: {
                noBooking: true,
                noRawat: true,
                noBpjs: true,
                noKtp: true,
                noHp: true,
                kodePoliBpjs: true,
                kodeDokterBpjs: true,
                pasienBaru: true,
                noRekamMedis: true,
                nomorReferensi: true,
                tanggalPeriksa: true,
                jamPraktek: true,
                jenisKunjungan: true,
                nomorAntrean: true,
                angkaAntrean: true,
                estimasiDilayani: true,
                sisaKuotaJkn: true,
                kuotaJkn: true,
                sisaKuotaNonJkn: true,
                kuotaNonJkn: true,
                status: true,
                registrasi: {
                    select: {
                        noRawat: true,
                        kodePoli: true,
                        kodeDokter: true,
                        tanggalRegistrasi: true,
                        dokter: {
                            select: {
                                namaDokter: true,
                            },
                        },
                        poliklinik: {
                            select: {
                                namaPoli: true,
                            },
                        },
                    },
                },
            },
            where: {
                noBooking: kodeBooking,
            },
        });
    }

    static async saveRegistrasiMobileJkn(
        tx: Prisma.TransactionClient,
        data: DataRegistrasiMobileJkn,
    ) {
        return await tx.$executeRaw`
                INSERT INTO referensi_mobilejkn_bpjs (
                    nobooking, 
                    no_rawat, 
                    nik, 
                    nomorkartu, 
                    nohp, 
                    kodepoli, 
                    pasienbaru, 
                    norm, 
                    tanggalperiksa, 
                    kodedokter, 
                    jampraktek, 
                    jeniskunjungan, 
                    nomorreferensi, 
                    nomorantrean, 
                    angkaantrean, 
                    estimasidilayani, 
                    kuotajkn, 
                    sisakuotajkn, 
                    kuotanonjkn, 
                    sisakuotanonjkn, 
                    status, 
                    validasi, 
                    statuskirim
                ) VALUES (
                    ${data.noBooking}, 
                    ${data.noRawat}, 
                    ${data.noKtp}, 
                    ${data.noBpjs}, 
                    ${data.noHp}, 
                    ${data.kodePoliBpjs}, 
                    ${data.pasienBaru}, 
                    ${data.noRekamMedis}, 
                    ${data.tanggalPeriksa}, 
                    ${data.kodeDokterBpjs}, 
                    ${data.jamPraktek}, 
                    ${data.jenisKunjungan}, 
                    ${data.nomorReferensi}, 
                    ${data.nomorAntrean}, 
                    ${data.angkaAntrean}, 
                    ${data.estimasiDilayani}, 
                    ${data.kuotaJkn}, 
                    ${data.sisaKuotaJkn}, 
                    ${data.kuotaNonJkn}, 
                    ${data.sisaKuotaNonJkn}, 
                    ${data.status}, 
                    ${data.validasi}, 
                    ${data.statusKirim}
                )
            `;
    }
}
