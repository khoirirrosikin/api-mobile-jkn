export type StatusAntreanRequest = {
    kodepoli: string;
    kodedokter: number;
    tanggalperiksa: string;
    jampraktek: string;
};

export type StatusAntreanResponse = {
    namapoli: string;
    namadokter: string;
    totalantrean: number;
    sisaantrean: number;
    antreanpanggil: string;
    sisakuotajkn: number;
    kuotajkn: number;
    sisakuotanonjkn: number;
    kuotanonjkn: number;
    keterangan: string;
};

export type AmbilAntreanRequest = {
    nomorkartu: string;
    nik: string;
    nohp: string;
    kodepoli: string;
    norm: string;
    tanggalperiksa: string;
    kodedokter: number;
    jampraktek: string;
    jeniskunjungan: number;
    nomorreferensi: string;
}

export type AmbilAntreanResponse = {
    nomorantrean: string;
    angkaantrean: string;
    kodebooking: string;
    norm: string;
    namapoli: string;
    namadokter: string;
    estimasidilayani: number;
    sisakuotajkn: number;
    kuotajkn: number;
    sisakuotanonjkn: number;
    kuotanonjkn: number;
    keterangan: string;
}

export type SisaAntreanRequest = {
    kodebooking: string;
}

export type SisaAntreanResponse = {
    nomorantrean: string;
    namapoli: string;
    namadokter: string;
    sisaantrean: number;
    antreanpanggil: string;
    waktutunggu: number;
    keterangan: string;
}

export type BatalAntreanRequest = {
    kodebooking: string;
    keterangan: string;
}

export type CheckinAntreanRequest = {
    kodebooking: string;
    waktu: number;
}
