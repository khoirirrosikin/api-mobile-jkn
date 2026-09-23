import { Prisma } from "@prisma/client";
import { NormalizeDataUtil } from "../utils/normalize-data.util";

export type JadwalOperasiPerPasienRequest = {
    nopeserta: string;
};

export type JadwalOperasiPerTanggalRequest = {
    tanggalawal: string;
    tanggalakhir: string;
};

export type JadwalOperasiResponse = {
    list: JadwalOperasiItem[];
};

export type JadwalOperasiItem = {
    kodebooking: string;
    tanggaloperasi: string;
    jenistindakan: string;
    kodepoli: string;
    namapoli: string;
    terlaksana: number;
    nopeserta?: string;
    lastupdate?: number;
};

export type BookingOperasiWithRelations = Prisma.BookingOperasiGetPayload<{
    select: {
        noRawat: true;
        tanggal: true;
        status: true;
        paketOperasi: {
            select: {
                namaTindakan: true;
            };
        };
        registrasi: {
            select: {
                pasien: {
                    select: {
                        noBpjs: true;
                    };
                };
                poliklinik: {
                    select: {
                        namaPoli: true,
                        poliBpjs: {
                            select: {
                                kodePoliBpjs: true,
                            },
                        },
                    };
                };
            };
        };
    };
}>;

export function toJadwalOperasiResponse(
    operasi: BookingOperasiWithRelations[],
    includePasienInfo: boolean = true,
) {
    const dataOperasi = operasi.map((item) => {
        const result: any = {
            kodebooking: item.noRawat,
            tanggaloperasi: item.tanggal,
            jenistindakan: item.paketOperasi.namaTindakan,
            kodepoli:
                item.registrasi.poliklinik.poliBpjs?.kodePoliBpjs || "BED",
            namapoli: NormalizeDataUtil.normalizePoli(
                item.registrasi.poliklinik.namaPoli,
            ),
            terlaksana: item.status === "Menunggu" ? 0 : 1,
        };

        if (includePasienInfo && item.registrasi?.pasien?.noBpjs) {
            result.nopeserta = item.registrasi.pasien.noBpjs ?? "-";
            result.lastupdate = new Date().getTime();
        }

        return result;
    });

    return {
        list: dataOperasi,
    };
}
