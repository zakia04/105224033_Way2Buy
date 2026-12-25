import { randomUUID } from "node:crypto";
import { createSecurityLogger } from "@/lib/security/logger";
import type {
  SecurityAlert,
  SecurityEvent,
} from "@/lib/security/types";

export interface IncidentSimulationResult {
  simulationId: string;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  events: SecurityEvent[];
  alerts: SecurityAlert[];
  containment: "SIMULATED_ONLY";
  recoveryValidated: boolean;
}

export function runIncidentSimulation(): IncidentSimulationResult {
  const startedAt = new Date();
  const start = performance.now();
  const events: SecurityEvent[] = [];
  const alerts: SecurityAlert[] = [];
  const logger = createSecurityLogger({
    event: () => {},
    alert: () => {},
  });

  function record(input: Parameters<typeof logger.record>[0]) {
    const result = logger.record(input);
    events.push(result.event);
    alerts.push(...result.alerts);
    return result;
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    record({
      eventType: "auth.login.failure",
      severity: "WARN",
      outcome: "failure",
      actorId: "synthetic-credential-actor-01",
      resource: "/api/auth/sign-in/email",
      correlationId: `synthetic-request-${attempt + 1}`,
    });
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    record({
      eventType: "access.unauthorized",
      severity: "WARN",
      outcome: "denied",
      actorId: "synthetic-admin-actor-02",
      resource: "/api/v1/admin/pesanan",
      correlationId: `synthetic-admin-request-${attempt + 1}`,
    });
  }

  for (const resourceId of ["synthetic-product-01", "synthetic-product-02"]) {
    record({
      eventType: "access.ownership_denied",
      severity: "WARN",
      outcome: "denied",
      actorId: "synthetic-owner-actor-03",
      resource: resourceId,
    });
  }

  record({
    eventType: "incident.containment.simulated",
    severity: "INFO",
    outcome: "success",
    actorId: "synthetic-incident-commander",
    resource: "synthetic-credential-actor-01",
  });
  record({
    eventType: "auth.login.success",
    severity: "INFO",
    outcome: "success",
    actorId: "synthetic-recovery-check",
    resource: "/api/auth/sign-in/email",
    correlationId: "synthetic-recovery-request",
  });
  const recovery = record({
    eventType: "incident.recovery.checked",
    severity: "INFO",
    outcome: "success",
    actorId: "synthetic-security-analyst",
    resource: "no-new-brute-force-alerts",
  });
  const detectedScenarios = new Set(
    alerts.map((alert) => alert.scenario),
  );

  return {
    simulationId: randomUUID(),
    startedAt: startedAt.toISOString(),
    completedAt: new Date().toISOString(),
    durationMs: Number((performance.now() - start).toFixed(2)),
    events,
    alerts,
    containment: "SIMULATED_ONLY",
    recoveryValidated:
      detectedScenarios.has("AUTH_BRUTE_FORCE") &&
      detectedScenarios.has("PRIVILEGE_ABUSE") &&
      detectedScenarios.has("IDOR_PATTERN") &&
      recovery.alerts.length === 0 &&
      events.at(-2)?.eventType === "auth.login.success",
  };
}
