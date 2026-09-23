import { prismaClient } from "../application/database";

export class OperasiRepository {
    static async findJadwalOperasi(tanggalAwal: string, tanggalAkhir: string) {
        return prismaClient.bookingOperasi.findMany({
            select: {
                noRawat: true,
                tanggal: true,
                status: true,
                paketOperasi: {
                    select: {
                        namaTindakan: true,
                    },
                },
                registrasi: {
                    select: {
                        pasien: {
                            select: {
                                noBpjs: true,
                            },
                        },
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
                },
            },
            where: {
                tanggal: {
                    gte: tanggalAwal,
                    lte: tanggalAkhir,
                },
            },
            orderBy: {
                tanggal: "asc",
            },
        });
    }

    static async findOperasiPasien(noBpjs: string) {
        return prismaClient.bookingOperasi.findMany({
            select: {
                noRawat: true,
                tanggal: true,
                status: true,
                paketOperasi: {
                    select: {
                        namaTindakan: true,
                    },
                },
                registrasi: {
                    select: {
                        pasien: {
                            select: {
                                noBpjs: true,
                            },
                        },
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
                },
            },
            where: {
                status: {
                    not: "Selesai",
                },
                registrasi: {
                    pasien: {
                        noBpjs: noBpjs,
                    },
                },
            },
            orderBy: [{ tanggal: "asc" }, { jamMulai: "asc" }],
        });
    }
}
