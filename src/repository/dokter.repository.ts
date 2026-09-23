import { prismaClient } from "../application/database";

export interface FindJadwalDokterParams {
    kodeDokter: string;
    hariKerja: string;
    kodePoli: string;
    jamMulai: string;
    jamSelesai: string;
}

export class DokterRepository {
    static async findDokterBpjsByKodeDokterBpjs(kodeDokterBpjs: string) {
        return prismaClient.dokterBpjs.findFirst({
            where: {
                kodeDokterBpjs: kodeDokterBpjs,
            },
            include: {
                dokter: true,
            },
        });
    }

    static async findJadwalDokter(params: FindJadwalDokterParams) {
        return prismaClient.jadwalDokter.findFirst({
            where: {
                kodeDokter: params.kodeDokter,
                hariKerja: params.hariKerja,
                kodePoli: params.kodePoli,
                jamMulai: params.jamMulai,
                jamSelesai: params.jamSelesai,
            },
        });
    }
}
