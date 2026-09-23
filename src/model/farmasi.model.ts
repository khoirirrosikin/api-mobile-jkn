export type AntreanFarmasiRequest = {
    kodebooking: string;
};

export type AmbilAntreanFarmasiResponse = {
    jenisresep: string;
    nomorantrean: number;
    keterangan: string;
};

export type StatusAntreanFarmasiResponse = {
    jenisresep: string;
    totalantrean: number;
    sisaantrean: number;
    antreanpanggil: number;
    keterangan: string;
};

