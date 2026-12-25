import { spawn } from "node:child_process";
import { appendFile, mkdir, stat, unlink } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { pipeline } from "node:stream/promises";
import {
  createBackupCipher,
  readBackupEncryptionKey,
} from "@/lib/security/backup-envelope";
import { parsePostgreSqlConnection } from "@/scripts/security/postgres-connection";

async function main() {
  const source = process.env.WAY2BUY_BACKUP_DATABASE_URL;
  if (!source) {
    throw new Error("Set WAY2BUY_BACKUP_DATABASE_URL to the intended source.");
  }

  const connection = parsePostgreSqlConnection(source);
  const key = readBackupEncryptionKey();
  const directory = path.resolve(".lab/backups");
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const output = path.join(directory, `way2buy-${timestamp}-${randomUUID()}.w2bb`);
  const startedAt = new Date();
  const monotonicStart = performance.now();
  await mkdir(directory, { recursive: true, mode: 0o700 });

  const dump = spawn(
    "pg_dump",
    ["--format=custom", "--no-owner", "--no-privileges"],
    {
      env: connection.env,
      stdio: ["ignore", "pipe", "ignore"],
    },
  );
  const exitCode = new Promise<number>((resolve, reject) => {
    dump.once("error", () => reject(new Error("pg_dump is unavailable.")));
    dump.once("close", (code) =>
      resolve(code ?? 1),
    );
  });
  const { cipher, header, getTag } = createBackupCipher(key);
  const destination = createWriteStream(output, {
    flags: "wx",
    mode: 0o600,
  });

  try {
    await new Promise<void>((resolve, reject) => {
      destination.write(header, (error) => {
        if (error) reject(error);
        else resolve();
      });
    });
    await Promise.all([
      pipeline(dump.stdout, cipher, destination),
      exitCode.then((code) => {
        if (code !== 0) {
          throw new Error("pg_dump failed.");
        }
      }),
    ]);
    await appendFile(output, getTag(), { mode: 0o600 });
    const { size } = await stat(output);
    key.fill(0);
    console.log(
      JSON.stringify({
        eventType: "backup.completed",
        startedAt: startedAt.toISOString(),
        completedAt: new Date().toISOString(),
        durationMs: Number((performance.now() - monotonicStart).toFixed(2)),
        encryptedFile: path.relative(process.cwd(), output),
        sizeBytes: size,
      }),
    );
  } catch {
    dump.kill();
    destination.destroy();
    key.fill(0);
    await unlink(output).catch(() => {});
    throw new Error("Backup failed; no backup was reported as successful.");
  }
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error
      ? error.message
      : "Backup failed; check local PostgreSQL tooling.",
  );
  process.exitCode = 1;
});
