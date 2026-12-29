import { describe, expect, it } from "vitest";
import { boleh, cakupanItem, type Pengguna } from "@/lib/otorisasi";

const pengguna: Pengguna = { id: "pengguna-1", peran: "PENGGUNA" };
const admin: Pengguna = { id: "admin-1", peran: "ADMIN" };
describe("matriks otorisasi", () => {
  it.each([
    ["item:buat", pengguna, true],
    ["item:buat", admin, true],
    ["item:kelola-semua", pengguna, false],
    ["item:kelola-semua", admin, true],
    ["kriptografi:dekripsi", pengguna, false],
    ["kriptografi:dekripsi", admin, true],
    ["kriptografi:kunci:kelola", pengguna, false],
    ["kriptografi:kunci:kelola", admin, true],
    ["pengguna:lihat", pengguna, false],
    ["pengguna:lihat", admin, true],
    ["pengguna:ubah-peran", pengguna, false],
    ["pengguna:ubah-peran", admin, true],
  ] as const)("%s untuk %o", (izin, p, ekspektasi) => {
    expect(boleh(p, izin)).toBe(ekspektasi);
  });

  it("membatasi cakupan pengguna ke item miliknya", () => {
    expect(cakupanItem(pengguna)).toEqual({ pemilikId: "pengguna-1" });
    expect(cakupanItem(admin)).toEqual({});
  });
});
