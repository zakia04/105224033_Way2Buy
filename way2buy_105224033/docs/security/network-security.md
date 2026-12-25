# Network Security

## Verified configuration

| Area | Implemented control | Boundary / unverified |
|---|---|---|
| Local Next.js development | `npm run dev` passes `--hostname 127.0.0.1`; the development listener is limited to loopback. | This does not protect a separate deployment or override a user-supplied command. |
| Docker host port | `compose.yaml` publishes `127.0.0.1:3000:3000`. | The app listens on `0.0.0.0:3000` inside its container so Docker can forward the loopback-published port. |
| Database | There is no PostgreSQL service or published database port in this Compose file. | The app uses an externally configured database URL. Database firewall rules and deployment network are not visible here. |
| Container privileges | The app container drops Linux capabilities, uses `no-new-privileges`, a read-only root, and a read-only keyring mount. | Container behavior has not been exercised because the Docker daemon is unavailable in this environment. |
| Logs | The Docker `local` logging driver is configured for 10 MB per file and five files. | This is bounded local container logging, not a remote central log service. |

The Dockerfile's `EXPOSE 3000` is image metadata; it does not publish a host
port. Do not infer an internet-facing firewall or network policy from either
`EXPOSE` or the loopback binding. No reverse-proxy or production network
configuration is included in this repository.

## Safe local checks

Start the app with `npm run dev`, then inspect the listener locally. To examine
external exposure, run an approved scanner from a separate device against a
known host and record the target, date, and results without scanning unrelated
systems. Nmap was not available for this verification, and no external target
was tested.

## Operational recommendations (not implemented here)

- Keep the production database on a private network and allow only the app's
  required source; do not publish PostgreSQL to the public internet.
- Restrict production ingress to HTTPS through an approved edge proxy or
  hosting platform; separately configure egress and administrative access.
- Monitor and review firewall, cloud security-group, and container-network
  changes.
