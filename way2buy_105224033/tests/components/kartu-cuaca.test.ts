import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const mocks = vi.hoisted(() => ({
  ambilCuaca: vi.fn(),
}));

vi.mock("@/lib/eksternal/cuaca", () => ({
  ambilCuaca: mocks.ambilCuaca,
}));

import { KartuCuaca } from "@/components/KartuCuaca";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("KartuCuaca", () => {
  it("menampilkan pesan ramah dan membiarkan katalog tetap digunakan saat cuaca gagal", async () => {
    mocks.ambilCuaca.mockResolvedValue(null);

    const markup = renderToStaticMarkup(await KartuCuaca());

    expect(markup).toContain('role="status"');
    expect(markup).toContain("Data suhu kampus belum tersedia.");
    expect(markup).toContain("Katalog tetap dapat digunakan.");
  });

  it("menampilkan data cuaca yang sudah diproses", async () => {
    mocks.ambilCuaca.mockResolvedValue({
      suhuC: 31.2,
      waktu: "2026-10-16T15:30",
    });

    const markup = renderToStaticMarkup(await KartuCuaca());

    expect(markup).toContain("31.2 °C");
    expect(markup).toContain("15:30 WIB");
    expect(markup).toContain("sumber Open-Meteo");
  });
});
