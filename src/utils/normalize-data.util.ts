import {
    differenceInYears,
    differenceInMonths,
    differenceInDays,
} from "date-fns";

export class NormalizeDataUtil {
    static normalizePoli(namaPoli: string): string {
        if (/igd/i.test(namaPoli)) {
            return "Instalasi Gawat Darurat";
        }

        const clean = namaPoli.replace(/^\s*(poliklinik|poli)\s*/i, "").trim();

        const titleCase = clean
            .toLowerCase()
            .replace(/\b\w/g, (char) => char.toUpperCase());

        return `${titleCase}`;
    }

    static hitungUmur(
        tanggalPeriksa: string,
        tanggalLahir: string,
    ): { umur: number; status: string } {
        const tahun = differenceInYears(tanggalPeriksa, tanggalLahir);
        if (tahun >= 1) return { umur: tahun, status: "Th" };

        const bulan = differenceInMonths(tanggalPeriksa, tanggalLahir);
        if (bulan >= 1) return { umur: bulan, status: "Bl" };

        const hari = differenceInDays(tanggalPeriksa, tanggalLahir);
        return { umur: hari, status: "Hr" };
    }

    static setTimeOnDate(date: string, jam: string): Date {
        const [h = 0, m = 0, s = 0] = jam.split(":").map(Number);

        const d = new Date(date);
        d.setHours(h, m, s);

        return d;
    }
}
