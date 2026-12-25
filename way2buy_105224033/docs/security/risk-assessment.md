# Security Risk Assessment

This assessment separates controls present in source from checks that were
actually executed. Likelihood/impact are qualitative priorities, not
production incident statistics.

| Risk | Current controls evidenced in source | Residual risk / status |
|---|---|---|
| Account takeover and brute force | Better Auth handles sign-in; failed/successful email logins are recorded with a process-keyed HMAC identity; five failures in five minutes trigger a HIGH alert. | No rate limiting, lockout, MFA, or external alert delivery is implemented. Detection is process-local and not an enforcement control. |
| Privilege abuse | Server-side DAL and permission checks; unauthorized accesses are recorded; three denials for one actor in ten minutes trigger a HIGH alert. | Cross-worker correlation and remote log retention are absent; validate deployment roles and sessions separately. |
| IDOR / ownership probing | Route/service ownership checks remain server-side; ownership-denied events are recorded; two distinct resource denials or three repeats in ten minutes trigger a HIGH alert. | Detection does not replace authorization and cannot identify attacks split across workers. Mock tests do not prove live DB policy. |
| Backup disclosure or corruption | Backup archive encryption with AES-256-GCM; authentication failure rejects decryption; restore guard requires an explicit local test target. | Backup/restore has not run because Docker daemon and local PostgreSQL tools are unavailable. Key escrow, offline copies, and retention are operator responsibilities. |
| Data in transit | Local dev and Compose host port use loopback. Better Auth can set secure cookies when HTTPS/configuration enables it. | No TLS termination/HSTS/reverse-proxy config is in this repository; production TLS is NOT VERIFIED. |
| Log disclosure/loss | Sanitization and identity pseudonymization; Docker local log rotation configured. | Logs are not persisted by the app or sent to a central service. In-memory detection state is lost on restart. |

## Priority actions

1. Configure and verify production HTTPS, secure cookie attributes, and
   network/database allowlists.
2. Add a managed, access-controlled central log sink with retention and alert
   routing; then test multi-instance detection.
3. Add appropriate login/order rate limits and review MFA for administrator
   accounts.
4. Run repeatable encrypted backup/restore drills on an isolated PostgreSQL
   environment and document key escrow/rotation.
5. Run Gitleaks/SCA and an approved external network scan in CI or a controlled
   environment.
