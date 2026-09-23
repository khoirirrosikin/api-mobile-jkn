import { prismaClient } from "../application/database";

export class PoliklinikRepository {
    static async findByKode(kodePoli: string) {
        return prismaClient.poliBpjs.findFirst({
            where: {
                kodePoliBpjs: kodePoli,
            },
            include: {
                poliklinik: true,
            },
        });
    }

    static async findPoliBpjsByKodePoliBpjs(kodePoliBpjs: string) {
        return prismaClient.poliBpjs.findFirst({
            where: {
                kodePoliBpjs: kodePoliBpjs,
            },
            include: {
                poliklinik: true,
            },
        });
    }
}
