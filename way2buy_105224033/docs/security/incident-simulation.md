# Repeatable Incident Simulation

Run the synthetic simulation with:

```powershell
npm run security:simulate
```

It creates synthetic login failures, denied admin attempts, and denied
cross-owner resource attempts; verifies the three detection scenarios; records
a simulated containment event; and checks a synthetic recovery event. It does
not contact Better Auth, PostgreSQL, a firewall, an external service, or a
real user.

## Last executed result

| Field | Actual result |
|---|---|
| Command | `npm run security:simulate` |
| Started (UTC) | `2026-12-25T18:56:30.397Z` |
| Completed (UTC) | `2026-12-25T18:56:30.406Z` |
| Duration | 4.72 ms |
| Events / alerts | 13 synthetic events / 3 HIGH alerts |
| Detected scenarios | `AUTH_BRUTE_FORCE`, `PRIVILEGE_ABUSE`, `IDOR_PATTERN` |
| Recovery check | `recoveryValidated: true` |
| Containment | `SIMULATED_ONLY` — no real blocking or containment occurred |

The run is repeatable and generates a new simulation ID. Its result is a
functional check of in-process rules, not evidence that a production SOC,
central log sink, network defense, or incident recovery procedure has been
exercised.
