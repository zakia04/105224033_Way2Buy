import { describe, expect, it } from "vitest";
import { vi } from "vitest";

vi.mock("server-only", () => ({}));
import { runIncidentSimulation } from "@/lib/security/incident-simulation";

describe("simulasi incident response", () => {
  it("dapat dijalankan ulang dengan alert dan pemeriksaan recovery sintetis", () => {
    const firstRun = runIncidentSimulation();
    const secondRun = runIncidentSimulation();

    for (const result of [firstRun, secondRun]) {
      expect(result.recoveryValidated).toBe(true);
      expect(result.containment).toBe("SIMULATED_ONLY");
      expect(result.events).toHaveLength(13);
      expect(result.alerts.map((alert) => alert.scenario).sort()).toEqual([
        "AUTH_BRUTE_FORCE",
        "IDOR_PATTERN",
        "PRIVILEGE_ABUSE",
      ]);
      expect(Date.parse(result.startedAt)).not.toBeNaN();
      expect(Date.parse(result.completedAt)).not.toBeNaN();
    }

    expect(firstRun.simulationId).not.toBe(secondRun.simulationId);
  });
});
