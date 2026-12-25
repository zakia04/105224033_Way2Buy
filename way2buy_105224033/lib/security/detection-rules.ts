import type {
  SecurityAlert,
  SecurityEvent,
  SecurityScenario,
} from "@/lib/security/types";

const LOGIN_WINDOW_MS = 5 * 60 * 1000;
const LOGIN_FAILURE_THRESHOLD = 5;
const ACCESS_WINDOW_MS = 10 * 60 * 1000;
const UNAUTHORIZED_THRESHOLD = 3;
const IDOR_DISTINCT_RESOURCE_THRESHOLD = 2;
const IDOR_REPEATED_RESOURCE_THRESHOLD = 3;

interface TimedEvent {
  event: SecurityEvent;
  time: number;
}

interface EventWindow {
  entries: TimedEvent[];
  firstActive: number;
  resourceCounts: Map<string, number>;
}

function windowFor(
  windows: Map<string, EventWindow>,
  actorId: string,
): EventWindow {
  let window = windows.get(actorId);
  if (!window) {
    window = { entries: [], firstActive: 0, resourceCounts: new Map() };
    windows.set(actorId, window);
  }
  return window;
}

function pruneWindow(
  window: EventWindow,
  time: number,
  duration: number,
  trackResources = false,
) {
  while (
    window.firstActive < window.entries.length &&
    time - window.entries[window.firstActive].time > duration
  ) {
    const expired = window.entries[window.firstActive++];
    if (trackResources) {
      const resource = expired.event.resource || "unknown";
      const remaining = (window.resourceCounts.get(resource) ?? 1) - 1;
      if (remaining === 0) {
        window.resourceCounts.delete(resource);
      } else {
        window.resourceCounts.set(resource, remaining);
      }
    }
  }
}

function recentEvents(window: EventWindow, count: number): SecurityEvent[] {
  return window.entries
    .slice(Math.max(window.firstActive, window.entries.length - count))
    .map(({ event }) => event);
}

function eventTime(event: SecurityEvent): number | null {
  const timestamp = Date.parse(event.timestamp);
  return Number.isFinite(timestamp) ? timestamp : null;
}

function makeAlert(
  scenario: SecurityScenario,
  title: string,
  recommendation: string,
  actorId: string,
  trigger: SecurityEvent,
  matchedEvents: SecurityEvent[],
): SecurityAlert {
  return {
    alertId: `${scenario}:${trigger.eventId}`,
    timestamp: trigger.timestamp,
    severity: "HIGH",
    scenario,
    title,
    actorId,
    matchedEventIds: matchedEvents.map((event) => event.eventId),
    recommendation,
  };
}

export function evaluateSecurityRules(
  input: readonly SecurityEvent[],
): SecurityAlert[] {
  const events = [...input]
    .map((event) => ({ event, time: eventTime(event) }))
    .filter(
      (entry): entry is { event: SecurityEvent; time: number } =>
        entry.time !== null,
    )
    .sort((left, right) => left.time - right.time);
  const alerts: SecurityAlert[] = [];
  const loginFailures = new Map<string, EventWindow>();
  const unauthorizedAccess = new Map<string, EventWindow>();
  const ownershipDenials = new Map<string, EventWindow>();

  for (const { event, time } of events) {
    const actorId = event.actorId || "unattributed";

    if (event.eventType === "auth.login.failure") {
      const window = windowFor(loginFailures, actorId);
      pruneWindow(window, time, LOGIN_WINDOW_MS);
      window.entries.push({ event, time });
      const failureCount = window.entries.length - window.firstActive;

      if (failureCount === LOGIN_FAILURE_THRESHOLD) {
        alerts.push(
          makeAlert(
            "AUTH_BRUTE_FORCE",
            "Percobaan login gagal berulang",
            "Validasi bukti login, rate-limit sumber terpercaya, dan tinjau akun terkait.",
            actorId,
            event,
            recentEvents(window, LOGIN_FAILURE_THRESHOLD),
          ),
        );
      }
    }

    if (event.eventType === "access.unauthorized") {
      const window = windowFor(unauthorizedAccess, actorId);
      pruneWindow(window, time, ACCESS_WINDOW_MS);
      window.entries.push({ event, time });
      const deniedCount = window.entries.length - window.firstActive;

      if (deniedCount === UNAUTHORIZED_THRESHOLD) {
        alerts.push(
          makeAlert(
            "PRIVILEGE_ABUSE",
            "Percobaan akses tanpa hak berulang",
            "Tinjau role dan aktivitas actor; jangan menaikkan hak tanpa verifikasi.",
            actorId,
            event,
            recentEvents(window, UNAUTHORIZED_THRESHOLD),
          ),
        );
      }
    }

    if (event.eventType === "access.ownership_denied") {
      const window = windowFor(ownershipDenials, actorId);
      pruneWindow(window, time, ACCESS_WINDOW_MS, true);
      const priorDeniedCount = window.entries.length - window.firstActive;
      const priorResourceCount = window.resourceCounts.size;
      window.entries.push({ event, time });
      const resource = event.resource || "unknown";
      window.resourceCounts.set(
        resource,
        (window.resourceCounts.get(resource) ?? 0) + 1,
      );
      const deniedCount = priorDeniedCount + 1;
      const resourceCount = window.resourceCounts.size;
      const isThresholdReached =
        resourceCount >= IDOR_DISTINCT_RESOURCE_THRESHOLD ||
        deniedCount >= IDOR_REPEATED_RESOURCE_THRESHOLD;
      const wasAlreadyTriggered =
        priorResourceCount >= IDOR_DISTINCT_RESOURCE_THRESHOLD ||
        priorDeniedCount >= IDOR_REPEATED_RESOURCE_THRESHOLD;

      if (isThresholdReached && !wasAlreadyTriggered) {
        alerts.push(
          makeAlert(
            "IDOR_PATTERN",
            "Pola akses lintas kepemilikan terdeteksi",
            "Pertahankan penolakan server-side, periksa resource yang dituju, dan validasi sesi actor.",
            actorId,
            event,
            recentEvents(window, IDOR_REPEATED_RESOURCE_THRESHOLD),
          ),
        );
      }
    }
  }

  return alerts;
}
