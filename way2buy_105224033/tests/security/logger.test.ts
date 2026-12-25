import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  createSecurityLogger,
  pseudonymizeIdentity,
} from "@/lib/security/logger";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("security logger", () => {
  it("menghasilkan event JSON dengan timestamp UTC dan ID unik", () => {
    const lines: string[] = [];
    const logger = createSecurityLogger({
      event: (line) => lines.push(line),
      alert: vi.fn(),
    });

    const { event } = logger.record({
      eventType: "access.unauthorized",
      severity: "WARN",
      outcome: "denied",
      actorId: "user-synthetic-1",
      resource: "GET /api/v1/pengguna",
      correlationId: "request-synthetic-1",
    });

    expect(event.eventId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
    expect(event.timestamp).toMatch(/Z$/);
    expect(Date.parse(event.timestamp)).not.toBeNaN();
    expect(JSON.parse(lines[0])).toMatchObject({
      eventType: "access.unauthorized",
      severity: "WARN",
      outcome: "denied",
      actorId: "user-synthetic-1",
      correlationId: "request-synthetic-1",
    });
  });

  it("meredaksi secret dan menetralisasi log injection", () => {
    const lines: string[] = [];
    const logger = createSecurityLogger({
      event: (line) => lines.push(line),
      alert: vi.fn(),
    });

    logger.record({
      eventType: "auth.login.failure",
      severity: "WARN",
      outcome: "failure",
      actorId: "password=hunter2\r\nCRITICAL fake event",
      resource: "Authorization: Bearer abc.synthetic.secret",
    });

    expect(lines).toHaveLength(1);
    expect(lines[0]).not.toContain("hunter2");
    expect(lines[0]).not.toContain("abc.synthetic.secret");
    expect(lines[0]).not.toContain("\r");
    expect(lines[0]).not.toContain("\n");
    expect(() => JSON.parse(lines[0])).not.toThrow();
  });

  it("tidak mempertahankan alamat email atau material private key", () => {
    const lines: string[] = [];
    const logger = createSecurityLogger({
      event: (line) => lines.push(line),
      alert: vi.fn(),
    });

    logger.record({
      eventType: "admin.crypto_key.action_failed",
      severity: "ERROR",
      outcome: "failure",
      actorId: "admin@contoh.test",
      resource:
        "-----BEGIN PRIVATE KEY-----\nsynthetic-private-material\n-----END PRIVATE KEY-----",
    });

    expect(lines[0]).not.toContain("admin@contoh.test");
    expect(lines[0]).not.toContain("synthetic-private-material");
    expect(lines[0]).toContain("[REDACTED_EMAIL]");
    expect(lines[0]).toContain("[REDACTED_PRIVATE_KEY]");
  });

  it("menghasilkan pseudonym stabil untuk secret yang sama dan berbeda untuk secret lain", () => {
    vi.stubEnv("WAY2BUY_LOG_IDENTITY_SECRET", "synthetic-log-secret-one");
    const pseudonym = pseudonymizeIdentity("ani@contoh.test");

    expect(pseudonym).toMatch(/^actor-[a-f0-9]{20}$/);
    expect(pseudonym).toBe(pseudonymizeIdentity("ANI@CONTOH.TEST"));
    expect(pseudonym).not.toContain("ani@contoh.test");

    vi.stubEnv("WAY2BUY_LOG_IDENTITY_SECRET", "synthetic-log-secret-two");
    expect(pseudonymizeIdentity("ani@contoh.test")).not.toBe(pseudonym);
  });

  it("memberikan error konfigurasi jika secret tidak tersedia di production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("WAY2BUY_LOG_IDENTITY_SECRET", "");

    expect(() => pseudonymizeIdentity("ani@contoh.test")).toThrow(
      "WAY2BUY_LOG_IDENTITY_SECRET must be configured in production.",
    );
  });

  it("mengirim alert saat logger melewati threshold", () => {
    const alerts: string[] = [];
    const logger = createSecurityLogger({
      event: vi.fn(),
      alert: (line) => alerts.push(line),
    });

    for (let index = 0; index < 5; index += 1) {
      logger.record({
        eventType: "auth.login.failure",
        severity: "WARN",
        outcome: "failure",
        actorId: "actor-synthetic",
      });
    }

    expect(alerts).toHaveLength(1);
    expect(JSON.parse(alerts[0])).toMatchObject({
      eventType: "security.alert",
      scenario: "AUTH_BRUTE_FORCE",
      severity: "HIGH",
    });
  });
});
