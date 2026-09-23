import {
    JadwalOperasiPerTanggalRequest,
    JadwalOperasiResponse,
    JadwalOperasiPerPasienRequest,
    toJadwalOperasiResponse,
} from "../model/operasi.model";
import { Validation } from "../validation/validation";
import { OperasiValidation } from "../validation/operasi.validation";
import { ResponseError } from "../error/response.error";
import { OperasiRepository } from "../repository/operasi.repository";
import { WebResponse } from "../model/web.model";

export class OperasiService {
    static async jadwalOperasiPerTanggal(
        request: JadwalOperasiPerTanggalRequest,
    ): Promise<WebResponse<JadwalOperasiResponse>> {
        const dataRequest = Validation.validate(
            OperasiValidation.JADWAL_OPERASI_PER_TANGGAL,
            request,
        );

        const tanggalAwal = dataRequest.tanggalawal;
        const tanggalAkhir = dataRequest.tanggalakhir;

        if (tanggalAwal > tanggalAkhir) {
            throw new ResponseError(
                400,
                "Tanggal awal tidak boleh lebih besar dari tanggal akhir.",
            );
        }

        const jadwalOperasi = await OperasiRepository.findJadwalOperasi(
            tanggalAwal,
            tanggalAkhir,
        );

        const response: WebResponse<JadwalOperasiResponse> = {
            response: toJadwalOperasiResponse(jadwalOperasi),
            metadata: {
                message: "OK",
                code: 200,
            },
        };
        return response;
    }

    static async jadwalOperasiPerPasien(
        request: JadwalOperasiPerPasienRequest,
    ): Promise<WebResponse<JadwalOperasiResponse>> {
        const dataRequest = Validation.validate(
            OperasiValidation.JADWAL_OPERASI_PER_PASIEN,
            request,
        );

        const operasiPasien = await OperasiRepository.findOperasiPasien(
            dataRequest.nopeserta,
        );

        const response: WebResponse<JadwalOperasiResponse> = {
            response: toJadwalOperasiResponse(operasiPasien, false),
            metadata: {
                message: "OK",
                code: 200,
            },
        };
        return response;
    }
}
