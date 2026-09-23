import { prismaClient } from "../application/database";

export class SuratKontrolRepository {
    static async countByNoSuratKontrol(noSuratKontrol: string) {
        return await prismaClient.suratKontrolBpjs.count({
            where: {
                noSuratKontrol: noSuratKontrol,
            },
        });
    }

    static async findByNoSuratKontrol(noSuratKontrol: string) {
        return await prismaClient.suratKontrolBpjs.findFirst({
            where: {
                noSuratKontrol: noSuratKontrol,
            },
        });
    }

    static async countSepByNoSuratKontrol(noSuratKontrol: string) {
        return await prismaClient.sepBpjs.count({
            where: {
                noSkdp: noSuratKontrol,
            },
        });
    }
}