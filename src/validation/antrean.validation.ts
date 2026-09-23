import { z, ZodType } from "zod";

export class AntreanValidation {
    static readonly STATUS_ANTREAN: ZodType = z.object({
        kodepoli: z
            .string("Kode poli tidak boleh kosong.")
            .min(1, "Kode poli tidak boleh kosong."),
        kodedokter: z
            .number("Kode dokter tidak valid.")
            .min(1, "Kode dokter tidak boleh kosong."),
        tanggalperiksa: z.iso.date("Format tanggal periksa harus YYYY-MM-DD."),
        jampraktek: z
            .string("Jam praktek tidak boleh kosong.")
            .min(1, "Jam praktek tidak boleh kosong.")
            .regex(
                /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/,
                "Format jam praktek harus HH:MM-HH:MM (00:00-23:59)",
            ),
    });

    static readonly AMBIL_ANTREAN: ZodType = z.object({
        nomorkartu: z
            .string("Nomor kartu bpjs tidak boleh kosong.")
            .min(13, "Nomor kartu bpjs harus 13 digit.")
            .max(13, "Nomor kartu bpjs harus 13 digit."),
        nik: z
            .string("NIK tidak boleh kosong.")
            .min(16, "NIK harus 16 digit.")
            .max(16, "NIK harus 16 digit."),
        nohp: z
            .string("Nomor hp tidak boleh kosong.")
            .regex(/^[0-9]+$/, "Nomor hp harus berisi angka saja."),
        kodepoli: z
            .string("Kode poli tidak boleh kosong.")
            .min(1, "Kode poli tidak boleh kosong."),
        norm: z
            .string("Nomor rekam medis tidak boleh kosong.")
            .min(6, "Nomor rekam medis tidak boleh kurang dari 6 digit.")
            .max(8, "Nomor rekam medis tidak boleh lebih dari 8 digit."),
        tanggalperiksa: z.iso.date("Format tanggal periksa harus YYYY-MM-DD."),
        kodedokter: z
            .number("Kode dokter tidak valid.")
            .min(1, "Kode dokter tidak boleh kosong."),
        jampraktek: z
            .string("Jam praktek tidak boleh kosong.")
            .min(1, "Jam praktek tidak boleh kosong.")
            .regex(
                /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/,
                "Format jam praktek harus HH:MM-HH:MM (00:00-23:59)",
            ),
        jeniskunjungan: z
            .number("Jenis kunjungan tidak valid.")
            .min(1, "Jenis kunjungan tidak boleh kosong.")
            .max(4, "Jenis kunjungan tidak boleh lebih dari 4."),
        nomorreferensi: z
            .string("Nomor referensi tidak boleh kosong.")
            .min(1, "Nomor referensi tidak boleh kosong."),
    });

    static readonly SISA_ANTREAN: ZodType = z.object({
        kodebooking: z
            .string("Kode booking tidak boleh kosong.")
            .min(1, "Kode booking tidak boleh kosong."),
    });

    static readonly BATAL_ANTREAN: ZodType = z.object({
        kodebooking: z
            .string("Kode booking tidak boleh kosong.")
            .min(1, "Kode booking tidak boleh kosong."),
        keterangan: z
            .string("Keterangan tidak boleh kosong.")
            .min(1, "Keterangan tidak boleh kosong.")
            .max(200, "Keterangan tidak boleh lebih dari 200 karakter."),
    });

    static readonly CHECKIN_ANTREAN: ZodType = z.object({
        kodebooking: z
            .string("Kode booking tidak boleh kosong.")
            .min(1, "Kode booking tidak boleh kosong."),
        waktu: z
            .number("Waktu tidak valid.")
            .refine(
                (v) => Number.isSafeInteger(v) && v.toString().length === 13,
                "Waktu harus format timestamp dalam milisecond.",
            ),
    });
}
