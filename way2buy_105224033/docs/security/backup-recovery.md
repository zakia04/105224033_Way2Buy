# Backup and Recovery

## Encrypted backup utility

`npm run backup:create` uses `pg_dump` custom format and streams it through
AES-256-GCM into `.lab/backups/*.w2bb`. The envelope contains a version marker,
random 96-bit IV, ciphertext, and 128-bit authentication tag. The
`WAY2BUY_BACKUP_ENCRYPTION_KEY` must decode from canonical Base64 to exactly
32 bytes. The utility does not write a plaintext dump file.

Set `WAY2BUY_BACKUP_DATABASE_URL` and `WAY2BUY_BACKUP_ENCRYPTION_KEY` in the
ignored `.env.local` file from an approved secret source, then run (the npm
script uses the already-installed `dotenv-cli` to load that file):

```powershell
npm run backup:create
```

The command reports only the encrypted file path, its size, and timing. It
does not print the connection URL or key. Keep `.lab/backups` access-limited,
copy approved archives to a separately protected destination, define retention
and deletion procedures, and store the encryption key independently.
Off-site storage and automated retention are not configured here.

## Restore guardrails

`npm run backup:restore -- <path>` accepts only `.w2bb` files physically
inside `.lab/backups`. It requires:

- `WAY2BUY_RESTORE_DATABASE_URL` targeting `localhost`, `127.0.0.1`, or `::1`;
- a database name ending in `_restore_test` or `_recovery_test`;
- `WAY2BUY_RESTORE_CONFIRM=RESTORE_TO_LOCAL_TEST_DATABASE`; and
- a backup encryption key that authenticates the entire archive.

The restore streams authenticated plaintext to `pg_restore` without writing a
plaintext temporary archive. `pg_restore` uses `--single-transaction`,
`--exit-on-error`, and clean/if-exists behavior; it may replace objects in the
specified test database. Use a newly created, disposable local test database
and never point this command at a development or production database.

## Recovery verification

`npm run security:verify-backup` is designed to use only a locally cached
`postgres:16-alpine` Docker image, a unique container with `--network none`,
synthetic data, and no published host port. It encrypts a test dump, restores
it into a separate synthetic database, checks a marker, and removes the
container. It does not use `DATABASE_URL`.

In this verification the command reported **NOT_RUN** because the Docker
daemon was unavailable (`2026-12-25T18:47:11Z`). No real database backup or
restore was attempted. Local `pg_dump`/`pg_restore` availability and a
successful disaster-recovery drill remain unverified.
