import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { ambilCuaca } from "@/lib/eksternal/cuaca";

function stubFetch(fn: typeof fetch) {
  const fetchMock = vi.fn(fn);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("ambilCuaca", () => {
  it("uses the default endpoint when CUACA_API_URL is blank", async () => {
    vi.stubEnv("CUACA_API_URL", "");
    const fetchMock = stubFetch(async () =>
      Response.json({
        current: {
          time: "2026-10-16T15:30",
          temperature_2m: 31.2,
        },
      }),
    );

    await expect(ambilCuaca()).resolves.toMatchObject({ suhuC: 31.2 });

    const firstCall = fetchMock.mock.calls[0];
    expect(firstCall).toBeDefined();
    if (!firstCall) throw new Error("Fetch seharusnya dipanggil.");
    expect(new URL(firstCall[0].toString()).origin).toBe(
      "https://api.open-meteo.com",
    );
  });

  it("mengubah respons valid dan meminta parameter cuaca saat ini", async () => {
    const fetchMock = stubFetch(async () =>
      Response.json({
        current: {
          time: "2026-10-16T15:30",
          temperature_2m: 31.2,
        },
      }),
    );

    await expect(ambilCuaca()).resolves.toEqual({
      suhuC: 31.2,
      waktu: "2026-10-16T15:30",
    });

    const firstCall = fetchMock.mock.calls[0];
    expect(firstCall).toBeDefined();
    if (!firstCall) throw new Error("Fetch seharusnya dipanggil.");

    const input = firstCall[0];
    const url = new URL(input instanceof Request ? input.url : input.toString());
    expect(url.searchParams.get("current")).toBe("temperature_2m");
  });

  it("mengembalikan null saat layanan merespons 503", async () => {
    stubFetch(async () => new Response(null, { status: 503 }));

    await expect(ambilCuaca()).resolves.toBeNull();
  });

  it("mengembalikan null saat format respons berubah", async () => {
    stubFetch(async () =>
      Response.json({ current: { temp: "panas" } }),
    );

    await expect(ambilCuaca()).resolves.toBeNull();
  });

  it("mengembalikan null saat fetch timeout", async () => {
    stubFetch(async () => {
      throw new DOMException("habis", "TimeoutError");
    });

    await expect(ambilCuaca()).resolves.toBeNull();
  });

  it("mengembalikan null saat jaringan tidak tersedia", async () => {
    stubFetch(async () => {
      throw new TypeError("network unavailable");
    });

    await expect(ambilCuaca()).resolves.toBeNull();
  });
});
