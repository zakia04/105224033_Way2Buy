# TLS Configuration

## Current repository state

The local development URL is HTTP at `http://localhost:3000`. Compose exposes
the application only on host loopback, but does not terminate TLS. No
reverse-proxy, certificate, HTTPS redirect, HSTS, or production TLS
configuration was found in the repository. Production TLS is therefore
**not verified or claimed as enabled**.

Better Auth's installed cookie implementation defaults to `httpOnly` and
`SameSite=Lax`. Its secure-cookie behavior depends on the request protocol,
configured base URL, and production settings; HTTPS deployments may use the
`__Secure-` cookie prefix. The cookie name/prefix is not a fixed deployment
contract. This source-level behavior does not prove what a live proxy sends.

## Deployment checklist (required outside this repository)

1. Terminate TLS at the approved hosting platform or reverse proxy and
   redirect HTTP to HTTPS.
2. Configure the public `BETTER_AUTH_URL` with the HTTPS origin and ensure
   trusted forwarded-protocol headers are set only by the trusted proxy.
3. Verify the live `Set-Cookie` attributes (`Secure`, `HttpOnly`,
   `SameSite`) without recording or sharing the cookie value.
4. Enable HSTS only after HTTPS is complete for every relevant hostname and
   subdomain; select `includeSubDomains`/preload only after operational review.
5. Re-test login, logout, and session expiration through the public HTTPS
   endpoint.

These are deployment requirements, not controls implemented by the local
development server.
