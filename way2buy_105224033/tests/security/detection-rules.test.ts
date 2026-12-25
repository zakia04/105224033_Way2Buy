import { describe, expect, it } from "vitest";
import { evaluateSecurityRules } from "@/lib/security/detection-rules";
import type { SecurityEvent } from "@/lib/security/types";
import fixtures from "@/tests/fixtures/security-events.json";

const events = fixtures as SecurityEvent[];

describe("aturan deteksi keamanan", () => {
  it("memicu tiga skenario berdasarkan fixture sintetis", () => {
    const alerts = evaluateSecurityRules(events);

    expect(alerts.map((alert) => alert.scenario)).toEqual([
      "AUTH_BRUTE_FORCE",
      "PRIVILEGE_ABUSE",
      "IDOR_PATTERN",
    ]);
    expect(alerts.every((alert) => alert.severity === "HIGH")).toBe(true);
    expect(alerts[0].matchedEventIds).toHaveLength(5);
    expect(alerts[1].matchedEventIds).toHaveLength(3);
    expect(alerts[2].matchedEventIds).toHaveLength(2);
  });

  it("tidak menandai satu kegagalan login atau akses sah sebagai serangan", () => {
    const ordinaryActivity: SecurityEvent[] = [
      {
        eventId: "normal-login-fail-1",
        timestamp: "2026-12-26T00:00:00.000Z",
        eventType: "auth.login.failure",
        severity: "WARN",
        outcome: "failure",
        actorId: "synthetic-account-normal",
      },
      {
        eventId: "normal-login-success",
        timestamp: "2026-12-26T00:00:15.000Z",
        eventType: "auth.login.success",
        severity: "INFO",
        outcome: "success",
        actorId: "synthetic-account-normal",
      },
      {
        eventId: "normal-admin-denial",
        timestamp: "2026-12-26T00:00:30.000Z",
        eventType: "access.unauthorized",
        severity: "WARN",
        outcome: "denied",
        actorId: "synthetic-user-normal",
        resource: "GET /api/v1/pengguna",
      },
    ];

    expect(evaluateSecurityRules(ordinaryActivity)).toEqual([]);
  });

  it("mengelompokkan percobaan berdasarkan actor dan jendela waktu", () => {
    const outsideWindow = events.map((event) =>
      event.eventType === "auth.login.failure"
        ? {
            ...event,
            timestamp: new Date(
              Date.parse(event.timestamp) +
                (event.eventId === "fixture-login-05" ? 6 * 60 * 1000 : 0),
            ).toISOString(),
          }
        : event,
    );

    expect(
      evaluateSecurityRules(
        outsideWindow.filter((event) => event.eventType === "auth.login.failure"),
      ).some((alert) => alert.scenario === "AUTH_BRUTE_FORCE"),
    ).toBe(false);
  });
});
