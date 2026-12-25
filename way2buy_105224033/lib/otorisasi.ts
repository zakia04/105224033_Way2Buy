export type Peran = "PENGGUNA" | "ADMIN";

export type Pengguna = {
  id: string;
  peran: Peran;
};

export type Izin =
  | "item:buat"
  | "item:kelola-semua"
  | "kriptografi:dekripsi"
  | "kriptografi:kunci:kelola"
  | "pengguna:lihat"
  | "pengguna:ubah-peran";

export const IZIN: Record<Izin, readonly Peran[]> = {
  "item:buat": ["PENGGUNA", "ADMIN"],
  "item:kelola-semua": ["ADMIN"],
  "kriptografi:dekripsi": ["ADMIN"],
  "kriptografi:kunci:kelola": ["ADMIN"],
  "pengguna:lihat": ["ADMIN"],
  "pengguna:ubah-peran": ["ADMIN"],
};

export function boleh(p: Pengguna, izin: Izin): boolean {
  const peranDiizinkan: readonly Peran[] | undefined = IZIN[izin];
  return peranDiizinkan?.includes(p.peran) ?? false;
}

export function cakupanItem(p: Pengguna): { pemilikId?: string } {
  return boleh(p, "item:kelola-semua") ? {} : { pemilikId: p.id };
}
