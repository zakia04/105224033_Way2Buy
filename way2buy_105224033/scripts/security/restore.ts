import { spawn } from "node:child_process";
import { open, realpath, stat } from "node:fs/promises";
import { createReadStream } from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import {
  BACKUP_HEADER_LENGTH,
  BACKUP_TAG_LENGTH,
  createBackupDecipherFromEnvelope,
  readBackupEncryptionKey,
} from "@/lib/security/backup-envelope";
import { parsePostgreSqlConnection } from "@/scripts/security/postgres-connection";

async function main() {
  const backupArgument = process.argv[2];
  const targetUrl = process.env.WAY2BUY_RESTORE_DATABASE_URL;
  if (!backupArgument || !targetUrl) {
    throw new Error(
      "Provide a backup path and WAY2BUY_RESTORE_DATABASE_URL.",
    );
  }
  if (
    process.env.WAY2BUY_RESTORE_CONFIRM !==
    "RESTORE_TO_LOCAL_TEST_DATABASE"
  ) {
    throw new Error("Explicit local restore confirmation is required.");
  }

  const backupsDirectory = await realpath(path.resolve(".lab/backups"));
  const backupPath = path.resolve(backupArgument);
  const actualBackupPath = await realpath(backupPath);
  const relativePath = path.relative(backupsDirectory, actualBackupPath);
  if (
    relativePath.startsWith(`..${path.sep}`) ||
    relativePath === ".." ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error("Restore accepts only files inside .lab/backups.");
  }
  if (path.extname(actualBackupPath) !== ".w2bb") {
    throw new Error("Backup file extension is invalid.");
  }

  const connection = parsePostgreSqlConnection(targetUrl);
  if (!/(?:_restore_test|_recovery_test)$/.test(connection.database)) {
    throw new Error(
      "Restore target database must end in _restore_test or _recovery_test.",
    );
  }
  if (!["localhost", "127.0.0.1", "::1"].includes(connection.host)) {
    throw new Error("Restore target must be on this machine.");
  }

  const originalSource = process.env.WAY2BUY_BACKUP_DATABASE_URL;
  if (originalSource) {
    const source = parsePostgreSqlConnection(originalSource);
    if (
      source.host === connection.host &&
      source.port === connection.port &&
      source.database === connection.database
    ) {
      throw new Error("Restore source and target databases must differ.");
    }
  }

  const fileStats = await stat(actualBackupPath);
  if (fileStats.size <= BACKUP_HEADER_LENGTH + BACKUP_TAG_LENGTH) {
    throw new Error("Backup file is truncated.");
  }
  const file = await open(actualBackupPath, "r");
  const header = Buffer.alloc(BACKUP_HEADER_LENGTH);
  const tag = Buffer.alloc(BACKUP_TAG_LENGTH);
  try {
    const headerRead = await file.read(header, 0, header.length, 0);
    const tagRead = await file.read(
      tag,
      0,
      tag.length,
      fileStats.size - BACKUP_TAG_LENGTH,
    );
    if (
      headerRead.bytesRead !== header.length ||
      tagRead.bytesRead !== tag.length
    ) {
      throw new Error("Backup envelope is truncated.");
    }
  } finally {
    await file.close();
  }

  const key = readBackupEncryptionKey();
  const decipher = createBackupDecipherFromEnvelope(header, tag, key);
  const restore = spawn(
    "pg_restore",
    [
      "--clean",
      "--if-exists",
      "--no-owner",
      "--no-privileges",
      "--single-transaction",
      "--exit-on-error",
      "--dbname",
      connection.database,
    ],
    { env: connection.env, stdio: ["pipe", "ignore", "ignore"] },
  );
  const exitCode = new Promise<number>((resolve, reject) => {
    restore.once("error", () =>
      reject(new Error("pg_restore is unavailable.")),
    );
    restore.once("close", (code) => resolve(code ?? 1));
  });
  const startedAt = new Date();
  const monotonicStart = performance.now();

  try {
    const ciphertext = createReadStream(actualBackupPath, {
      start: BACKUP_HEADER_LENGTH,
      end: fileStats.size - BACKUP_TAG_LENGTH - 1,
    });
    await Promise.all([
      pipeline(ciphertext, decipher, restore.stdin),
      exitCode.then((code) => {
        if (code !== 0) {
          throw new Error("pg_restore failed.");
        }
      }),
    ]);
    key.fill(0);
    console.log(
      JSON.stringify({
        eventType: "backup.restore.completed",
        startedAt: startedAt.toISOString(),
        completedAt: new Date().toISOString(),
        durationMs: Number((performance.now() - monotonicStart).toFixed(2)),
        targetDatabase: connection.database,
      }),
    );
  } catch {
    restore.kill();
    key.fill(0);
    throw new Error(
      "Restore failed; verify the encrypted backup and isolated target.",
    );
  }
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "Restore failed.",
  );
  process.exitCode = 1;
});
