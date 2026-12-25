import { recordSecurityEvent } from "@/lib/security/logger";

export function catatKejadian(
  kejadian: "akses_ditolak",
  detail: { userId: string; itemId: string; rute: string },
) {
  recordSecurityEvent({
    eventType: "access.ownership_denied",
    severity: "WARN",
    outcome: "denied",
    actorId: detail.userId,
    resource: `${detail.rute}:${detail.itemId}`,
  });
}
