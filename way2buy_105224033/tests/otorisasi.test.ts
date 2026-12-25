import { describe, expect, it } from "vitest";
import { boleh, cakupanItem, type Pengguna } from "@/lib/otorisasi";

describe("otorisasi item", () => {
  const pengguna: Pengguna = { id: "pengguna-1", peran: "PENGGUNA" };
  const admin: Pengguna = { id: "admin-1", peran: "ADMIN" };

  it("menerapkan izin minimum untuk pengguna dan admin", () => {
    expect(boleh(pengguna, "item:buat")).toBe(true);
    expect(boleh(pengguna, "item:kelola-semua")).toBe(false);
    expect(boleh(pengguna, "kriptografi:dekripsi")).toBe(false);
    expect(boleh(pengguna, "kriptografi:kunci:kelola")).toBe(false);
    expect(boleh(pengguna, "pengguna:lihat")).toBe(false);
    expect(boleh(pengguna, "pengguna:ubah-peran")).toBe(false);
    expect(boleh(admin, "item:kelola-semua")).toBe(true);
    expect(boleh(admin, "kriptografi:dekripsi")).toBe(true);
    expect(boleh(admin, "kriptografi:kunci:kelola")).toBe(true);
    expect(boleh(admin, "pengguna:ubah-peran")).toBe(true);
  });

  it("membatasi cakupan pengguna ke item miliknya", () => {
    expect(cakupanItem(pengguna)).toEqual({ pemilikId: "pengguna-1" });
    expect(cakupanItem(admin)).toEqual({});
  });
});
