# Secrets Management

## Repository controls

- `.gitignore` excludes `.env*` except `.env.example`, `*.pem`, and `.lab/`.
- `.dockerignore` excludes environment files and log files.
- `.env.example` contains variable names and empty values only.
- The Docker app mounts `.lab/crypto-keys` read-only at
  `/run/secrets/way2buy-keyring`; production should replace this local path with
  an access-controlled secret volume.
- Backup encryption uses a distinct 32-byte key in Base64,
  `WAY2BUY_BACKUP_ENCRYPTION_KEY`; do not reuse the address-encryption key,
  Better Auth secret, database credential, or admin token.

## Operator handling

Generate random key material using a trusted local secret manager or
cryptographic random generator. Store it outside Git with access limited to
the operator/service that needs it. Do not paste secrets into tickets, logs,
screenshots, chat, command-line arguments, or source files. Rotate keys using a
documented migration and recovery plan; rotation is not automated by this
repository.

`npm run backup:create` requires an explicit `WAY2BUY_BACKUP_DATABASE_URL` and
`WAY2BUY_BACKUP_ENCRYPTION_KEY`. It writes an authenticated AES-256-GCM
encrypted archive beneath `.lab/backups/`. Keep the key separate from the
archive; losing it makes the backup unrecoverable.

## Verification limits

No `.env` file was opened or displayed during this work. Gitleaks was not
available. A custom pattern scan enumerated 489 reachable Git blobs while excluding
`.env*` paths. It found four generic secret-assignment candidates in three
local skill/reference documents and one mocked test fixture. A separate
working-tree scan covered 272 text files and found three generic candidates
in the same references plus a synthetic private-key marker in the logger
redaction test. Candidate values were not displayed; documentation candidates
were not manually classified. No AWS access-key or GitHub-token pattern was
reported. This limited heuristic scan is not equivalent to Gitleaks and
cannot prove that no secret exists; run a reviewed secret scanner in a
controlled environment.
