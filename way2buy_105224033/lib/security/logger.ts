import "server-only";

import { createHmac, randomUUID } from "node:crypto";
import { evaluateSecurityRules } from "@/lib/security/detection-rules";
import type {
  SecurityAlert,
  SecurityEvent,
  SecurityEventInput,
} from "@/lib/security/types";

const MAX_RETAINED_EVENTS = 1000;
const RETENTION_WINDOW_MS = 15 * 60 * 1000;

const secretAssignment =
  /\b(password|passwd|token|secret|cookie|authorization|private[_ -]?key|api[_ -]?key)\b\s*[:=]\s*(?:Bearer\s+)?[^\s,;]+/gi;
const bearerToken = /\bBearer\s+[A-Za-z0-9._~+/=-]+/gi;
const emailAddress = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;

function sanitize(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  return value
    .replace(
      /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/gi,
      "[REDACTED_PRIVATE_KEY]",
    )
    .replace(secretAssignment, "$1=[REDACTED]")
    .replace(bearerToken, "Bearer [REDACTED]")
    .replace(emailAddress, "[REDACTED_EMAIL]")
    .replace(/[\r\n\u0000-\u001f\u007f]+/g, " ")
    .slice(0, 160);
}

export function pseudonymizeIdentity(identity: string): string {
  const secret = process.env.WAY2BUY_LOG_IDENTITY_SECRET?.trim();
  if (!secret) {
    const environmentMessage =
      process.env.NODE_ENV === "production" ? " in production" : "";
    throw new Error(
      `Security logging configuration error: WAY2BUY_LOG_IDENTITY_SECRET must be configured${environmentMessage}.`,
    );
  }

  return `actor-${createHmac("sha256", secret)
    .update(identity.trim().toLowerCase())
    .digest("hex")
    .slice(0, 20)}`;
}

export interface SecurityLogSink {
  event(line: string): void;
  alert(line: string): void;
}

export function createSecurityLogger(
  sink: SecurityLogSink = {
    event: (line) => console.info(line),
    alert: (line) => console.warn(line),
  },
) {
  const retainedEvents: SecurityEvent[] = [];
  const emittedAlerts = new Map<string, number>();

  function record(input: SecurityEventInput): {
    event: SecurityEvent;
    alerts: SecurityAlert[];
  } {
    const event: SecurityEvent = {
      eventId: randomUUID(),
      timestamp: new Date().toISOString(),
      eventType: input.eventType,
      severity: input.severity,
      outcome: input.outcome,
      ...(sanitize(input.actorId)
        ? { actorId: sanitize(input.actorId) }
        : {}),
      ...(sanitize(input.resource)
        ? { resource: sanitize(input.resource) }
        : {}),
      ...(sanitize(input.correlationId)
        ? { correlationId: sanitize(input.correlationId) }
        : {}),
    };
    retainedEvents.push(event);

    const cutoff = Date.parse(event.timestamp) - RETENTION_WINDOW_MS;
    while (
      retainedEvents.length > MAX_RETAINED_EVENTS ||
      (retainedEvents[0] &&
        Date.parse(retainedEvents[0].timestamp) < cutoff)
    ) {
      retainedEvents.shift();
    }
    for (const [alertId, timestamp] of emittedAlerts) {
      if (timestamp < cutoff) {
        emittedAlerts.delete(alertId);
      }
    }

    sink.event(JSON.stringify(event));
    const freshAlerts = evaluateSecurityRules(retainedEvents).filter(
      (alert) => !emittedAlerts.has(alert.alertId),
    );
    for (const alert of freshAlerts) {
      emittedAlerts.set(alert.alertId, Date.parse(alert.timestamp));
      sink.alert(JSON.stringify({ ...alert, eventType: "security.alert" }));
    }

    return { event, alerts: freshAlerts };
  }

  return { record };
}

const securityLogger = createSecurityLogger();

export function recordSecurityEvent(input: SecurityEventInput) {
  return securityLogger.record(input);
}
