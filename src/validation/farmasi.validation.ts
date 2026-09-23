import { z, ZodType } from "zod";

export class FarmasiValidation {
    static readonly ANTREAN: ZodType = z.object({
        kodebooking: z
            .string("Kode booking tidak boleh kosong.")
            .min(1, "Kode booking tidak boleh kosong."),
    });
}
