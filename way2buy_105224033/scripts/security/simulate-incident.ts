import { runIncidentSimulation } from "@/lib/security/incident-simulation";

const result = runIncidentSimulation();
console.log(JSON.stringify(result, null, 2));

if (!result.recoveryValidated) {
  console.error("Simulasi insiden tidak memenuhi validasi pemulihan.");
  process.exitCode = 1;
}
