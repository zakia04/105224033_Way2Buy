# Logging and Monitoring

## Structured event flow

`lib/security/logger.ts` emits one JSON event per line to stdout and HIGH
alerts to stderr. Event fields include an ID, UTC timestamp, event type,
severity, outcome, and optional actor/resource/correlation identifiers.
String fields are sanitized for control characters, email addresses, common
secret assignments, Bearer tokens, and PEM private-key blocks.

Instrumented events include:

- Better Auth email sign-in success and failure (request passwords/bodies are
  not logged; account identity is HMAC-pseudonymized);
- unauthenticated and unauthorized access to selected API routes;
- denied product-order ownership checks; and
- crypto key activation, revocation, and action failures.

Login pseudonyms use a random HMAC key generated at process start. They are
stable only within a single process lifetime and cannot be correlated across
workers or restarts.

## Retention and boundaries

The in-memory detector retains at most 1,000 events within a 15-minute window.
It is bounded, process-local state and is lost on restart. The Compose Docker
logging driver is bounded to 10 MB per file and five files. This is local
container logging, **not** centralized monitoring, durable application audit
storage, or an alert notification channel.

Never add passwords, cookies, authorization headers, raw request bodies,
shipping addresses, private keys, or connection strings to security events.
Review any new event fields for personal data before deployment.

## Operator response

Review HIGH alerts in the configured container/runtime logs, validate
correlation IDs and the relevant server-side authorization result, preserve
required evidence securely, and follow
[`incident-response-playbook.md`](./incident-response-playbook.md). The
application does not automatically block an account, IP address, or network.
