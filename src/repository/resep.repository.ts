import { prismaClient } from "../application/database";

export class ResepRepository {
    static async countResepObatRacikan(noRawat: string) {
        return prismaClient.resepObat.count({
            where: {
                noRawat: noRawat,
                resepRacikan: {
                    some: {},
                },
            },
        });
    }

    static async countAntreanFarmasi(tanggalAntrean: string) {
        return prismaClient.antreanFarmasi.count({
            where: {
                tanggalAntrean: tanggalAntrean,
                noAntrean: {
                    not: null,
                },
            },
        });
    }

    static async countSisaAntreanFarmasi(tanggalAntrean: string) {
        return prismaClient.antreanFarmasi.count({
            where: {
                tanggalAntrean: tanggalAntrean,
                noAntrean: {
                    not: null,
                },
                statusAntrean: "DAFTAR",
            },
        });
    }

    static async lastAntreanFarmasiOnProcess(tanggalAntrean: string) {
        return prismaClient.antreanFarmasi.findFirst({
            where: {
                tanggalAntrean: tanggalAntrean,
                noAntrean: {
                    not: null,
                }
            },
            orderBy: {
                waktuSelesai: "desc",
            },
        });
    }
}
