# Alert Analysis

Rules are implemented in `lib/security/detection-rules.ts`. All generated
alerts currently use severity `HIGH`; alerts include matched event IDs and a
recommended human review action.

| Scenario | Trigger | Interpretation | First response |
|---|---|---|---|
| `AUTH_BRUTE_FORCE` | Five `auth.login.failure` events for one actor within five minutes. | Repeated sign-in failures for the same pseudonymous identity. A shared account, forgotten password, or automated client can be a false positive. | Check timestamps and login result context; use the trusted edge to rate-limit if warranted and follow account recovery procedure. |
| `PRIVILEGE_ABUSE` | Three `access.unauthorized` events for one actor within ten minutes. | Repeated attempts to use a route without the required permission. | Verify role/session and route authorization; preserve the request IDs and assess whether other objects were targeted. |
| `IDOR_PATTERN` | Two distinct resources denied for one actor within ten minutes, or three ownership denials for one actor in that window. | Repeated attempts to access resources outside the actor's ownership. | Confirm ownership-denial responses and investigate nearby activity. Do not weaken the server-side ownership check. |

Actor grouping depends on `actorId`; anonymous login identities are
HMAC-pseudonymized, while authenticated access events use the application user
ID. The HMAC key and detection state are per process, so distributed traffic
may evade the thresholds. Alert rules only detect and recommend: there is no
automatic lockout, rate limit, firewall change, or notification integration.
