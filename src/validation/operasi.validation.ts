import { z, ZodType } from "zod";

export class OperasiValidation {
    static readonly JADWAL_OPERASI_PER_TANGGAL: ZodType = z.object({
        tanggalawal: z.iso.date("Format tanggal awal harus YYYY-MM-DD."),
        tanggalakhir: z.iso.date("Format tanggal akhir harus YYYY-MM-DD."),
    });

    static readonly JADWAL_OPERASI_PER_PASIEN: ZodType = z.object({
        nopeserta: z
            .string("Nomor kartu bpjs tidak boleh kosong.")
            .min(13, "Nomor kartu bpjs harus 13 digit.")
            .max(13, "Nomor kartu bpjs harus 13 digit."),
    });
}
