import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  headers: vi.fn(),
  signUpEmail: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: mocks.headers,
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`);
  },
}));
vi.mock("@/lib/auth", () => ({
  auth: { api: { signUpEmail: mocks.signUpEmail } },
}));

import { daftar } from "@/app/(auth)/actions";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.headers.mockResolvedValue(new Headers());
  mocks.signUpEmail.mockResolvedValue({});
});

describe("Better Auth registration action", () => {
  it("does not forward a client-supplied role to Better Auth", async () => {
    const form = new FormData();
    form.set("name", "Akun Sintetis");
    form.set("email", "akun@contoh.test");
    form.set("password", "synthetic-password");
    form.set("role", "ADMIN");

    await expect(daftar({}, form)).rejects.toThrow("REDIRECT:/dasbor");

    expect(mocks.signUpEmail).toHaveBeenCalledWith({
      body: {
        name: "Akun Sintetis",
        email: "akun@contoh.test",
        password: "synthetic-password",
      },
      headers: expect.any(Headers),
    });
    expect(mocks.signUpEmail.mock.calls[0][0].body).not.toHaveProperty("role");
  });

  it("rejects invalid registration input before calling Better Auth", async () => {
    const form = new FormData();
    form.set("name", "A");
    form.set("email", "not-an-email");
    form.set("password", "short");

    const result = await daftar({}, form);

    expect(result.error).toBeDefined();
    expect(mocks.signUpEmail).not.toHaveBeenCalled();
  });
});
