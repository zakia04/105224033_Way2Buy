import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  handlers: {
    GET: vi.fn(),
    POST: vi.fn(),
    PATCH: vi.fn(),
    PUT: vi.fn(),
    DELETE: vi.fn(),
  },
  recordSecurityEvent: vi.fn(),
  pseudonymizeIdentity: vi.fn(),
}));

vi.mock("better-auth/next-js", () => ({
  toNextJsHandler: () => mocks.handlers,
}));
vi.mock("@/lib/auth", () => ({ auth: {} }));
vi.mock("@/lib/security/logger", () => ({
  recordSecurityEvent: mocks.recordSecurityEvent,
  pseudonymizeIdentity: mocks.pseudonymizeIdentity,
}));

import { POST } from "@/app/api/auth/[...all]/route";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.pseudonymizeIdentity.mockReturnValue("actor-pseudonym");
  mocks.handlers.POST.mockResolvedValue(new Response(null, { status: 200 }));
});

function request(url = "http://localhost/api/auth/sign-in/email") {
  return new Request(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-request-id": "request-synthetic-1",
    },
    body: JSON.stringify({
      email: "ani@contoh.test",
      password: "synthetic-password",
    }),
  });
}

describe("logging login Better Auth", () => {
  it("mencatat login berhasil tanpa email atau password mentah", async () => {
    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(mocks.pseudonymizeIdentity).toHaveBeenCalledWith("ani@contoh.test");
    expect(mocks.recordSecurityEvent).toHaveBeenCalledWith({
      eventType: "auth.login.success",
      severity: "INFO",
      outcome: "success",
      actorId: "actor-pseudonym",
      resource: "/api/auth/sign-in/email",
      correlationId: "request-synthetic-1",
    });
    const event = JSON.stringify(mocks.recordSecurityEvent.mock.calls[0][0]);
    expect(event).not.toContain("ani@contoh.test");
    expect(event).not.toContain("synthetic-password");
  });

  it("mencatat login gagal dan tetap meneruskan respons Better Auth", async () => {
    mocks.handlers.POST.mockResolvedValue(new Response(null, { status: 401 }));

    const response = await POST(request());

    expect(response.status).toBe(401);
    expect(mocks.recordSecurityEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: "auth.login.failure",
        severity: "WARN",
        outcome: "failure",
        actorId: "actor-pseudonym",
      }),
    );
  });

  it("tidak mengubah pencatatan endpoint Better Auth lain", async () => {
    await POST(request("http://localhost/api/auth/sign-out"));

    expect(mocks.handlers.POST).toHaveBeenCalled();
    expect(mocks.recordSecurityEvent).not.toHaveBeenCalled();
  });

  it("mencatat kegagalan tak terduga tanpa membungkam error handler", async () => {
    const failure = new Error("synthetic auth handler failure");
    mocks.handlers.POST.mockRejectedValue(failure);

    await expect(POST(request())).rejects.toBe(failure);
    expect(mocks.recordSecurityEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: "auth.login.failure",
        severity: "ERROR",
      }),
    );
  });
});
