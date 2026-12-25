export type SecuritySeverity = "INFO" | "WARN" | "ERROR" | "CRITICAL";

export type SecurityEventType =
  | "auth.login.success"
  | "auth.login.failure"
  | "access.unauthenticated"
  | "access.unauthorized"
  | "access.ownership_denied"
  | "admin.crypto_key.activated"
  | "admin.crypto_key.revoked"
  | "admin.crypto_key.action_failed"
  | "incident.containment.simulated"
  | "incident.recovery.checked";

export type SecurityOutcome = "success" | "failure" | "denied";

export interface SecurityEventInput {
  eventType: SecurityEventType;
  severity: SecuritySeverity;
  outcome: SecurityOutcome;
  actorId?: string;
  resource?: string;
  correlationId?: string;
}

export interface SecurityEvent extends SecurityEventInput {
  eventId: string;
  timestamp: string;
}

export type SecurityScenario =
  | "AUTH_BRUTE_FORCE"
  | "PRIVILEGE_ABUSE"
  | "IDOR_PATTERN";

export interface SecurityAlert {
  alertId: string;
  timestamp: string;
  severity: "HIGH";
  scenario: SecurityScenario;
  title: string;
  actorId: string;
  matchedEventIds: string[];
  recommendation: string;
}
