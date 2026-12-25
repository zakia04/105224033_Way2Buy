import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  headers: vi.fn(),
}));

vi.mock("react", () => ({
  cache: (fn: (...args: never[]) => unknown) => fn,
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  headers: mocks.headers,
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`);
  },
}));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));

import { ambilSesi, sesiWajib } from "@/lib/dal";

const sesi = (role: string) => ({
  user: {
    id: "user-synthetic",
    name: "Pengguna Sintetis",
    email: "user@contoh.test",
    role,
  },
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.headers.mockResolvedValue(
    new Headers({ cookie: "better-auth.session_token=synthetic-invalid" }),
  );
});

describe("DAL session verification", () => {
  it("returns null when Better Auth reports no valid session", async () => {
    mocks.getSession.mockResolvedValue(null);

    await expect(ambilSesi()).resolves.toBeNull();
    expect(mocks.getSession).toHaveBeenCalledWith({
      headers: expect.any(Headers),
    });
  });

  it("maps the verified Better Auth role and downgrades unknown roles", async () => {
    mocks.getSession.mockResolvedValueOnce(sesi("ADMIN"));
    await expect(ambilSesi()).resolves.toMatchObject({
      user: { id: "user-synthetic", role: "ADMIN" },
    });

    mocks.getSession.mockResolvedValueOnce(sesi("UNRECOGNIZED"));
    await expect(ambilSesi()).resolves.toMatchObject({
      user: { id: "user-synthetic", role: "PENGGUNA" },
    });
  });

  it("redirects a missing or invalid session from a required-session DAL call", async () => {
    mocks.getSession.mockResolvedValue(null);

    await expect(sesiWajib()).rejects.toThrow("REDIRECT:/masuk");
  });
});
