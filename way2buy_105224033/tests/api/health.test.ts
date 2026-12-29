import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  connection: vi.fn(),
  queryRaw: vi.fn(),
}));

vi.mock("next/server", () => ({
  connection: mocks.connection,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $queryRaw: mocks.queryRaw,
  },
}));

import { GET } from "@/app/api/health/route";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.connection.mockResolvedValue(undefined);
});

describe("GET /api/health", () => {
  it("mengembalikan 200 tanpa cache saat basis data tersedia", async () => {
    mocks.queryRaw.mockResolvedValue([{ "?column?": 1 }]);

    const response = await GET();
    const body = (await response.json()) as { status: string; waktu: string };

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(body.status).toBe("ok");
    expect(Number.isNaN(Date.parse(body.waktu))).toBe(false);
    expect(mocks.connection).toHaveBeenCalledTimes(1);
    expect(mocks.queryRaw).toHaveBeenCalledTimes(1);
  });

  it("mengembalikan 503 dan tidak membocorkan detail internal saat basis data gagal", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.queryRaw.mockRejectedValue(
      new Error("postgresql://rahasia:sandi@db.internal:5432/prod gagal"),
    );

    const response = await GET();
    const rawText = await response.text();
    const body = JSON.parse(rawText) as { status: string; komponen: string };

    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(body).toEqual({
      status: "gagal",
      komponen: "database",
    });
    expect(rawText).not.toContain("postgresql://");
    expect(rawText).not.toContain("sandi");
    expect(rawText).not.toContain("stack");
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(String(errorSpy.mock.calls[0]?.[0] ?? "")).not.toContain("sandi");
    errorSpy.mockRestore();
  });
});
