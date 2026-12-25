import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/eksternal/cuaca", () => ({
  ambilCuaca: vi.fn(),
}));

import { GET } from "@/app/api/v1/cuaca/route";
import { ambilCuaca } from "@/lib/eksternal/cuaca";

const cuacaUji = {
  suhuC: 31.2,
  waktu: "2026-10-16T15:30",
};

const mockAmbilCuaca = vi.mocked(ambilCuaca);

beforeEach(() => {
  vi.resetAllMocks();
});

describe("GET /api/v1/cuaca", () => {
  it("mengembalikan data cuaca dengan cache-control no-store", async () => {
    mockAmbilCuaca.mockResolvedValue(cuacaUji);

    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(response.headers.get("cache-control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual(cuacaUji);
  });

  it("mengembalikan Problem Details 503 saat data cuaca tidak tersedia", async () => {
    mockAmbilCuaca.mockResolvedValue(null);

    const response = await GET();

    expect(response.status).toBe(503);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    await expect(response.json()).resolves.toEqual({
      type: "about:blank",
      title: "Service Unavailable",
      status: 503,
      detail: "Layanan cuaca belum dapat dihubungi. Coba lagi beberapa saat.",
    });
  });
});
