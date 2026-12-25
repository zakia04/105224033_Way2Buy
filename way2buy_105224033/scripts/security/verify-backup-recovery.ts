import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomBytes, randomUUID } from "node:crypto";
import {
  decryptBackup,
  encryptBackup,
} from "@/lib/security/backup-envelope";

const image = "postgres:16-alpine";
const marker = "synthetic-backup-recovery-marker";

function docker(
  args: string[],
  input?: Buffer,
): Promise<{ code: number; stdout: Buffer }> {
  return new Promise((resolve, reject) => {
    const child = spawn("docker", args, {
      stdio: ["pipe", "pipe", "ignore"],
    });
    const chunks: Buffer[] = [];
    child.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));
    child.once("error", () => reject(new Error("Docker command unavailable.")));
    child.once("close", (code) =>
      resolve({ code: code ?? 1, stdout: Buffer.concat(chunks) }),
    );
    if (input) child.stdin.end(input);
    else child.stdin.end();
  });
}

async function main() {
  const startedAt = new Date();
  const monotonicStart = performance.now();
  let availability: { code: number; stdout: Buffer };
  try {
    availability = await docker(["info", "--format", "{{.ServerVersion}}"]);
  } catch {
    console.log(
      JSON.stringify({
        status: "NOT_RUN",
        reason: "Docker daemon or CLI is unavailable.",
        checkedAt: new Date().toISOString(),
      }),
    );
    process.exitCode = 2;
    return;
  }
  if (availability.code !== 0) {
    console.log(
      JSON.stringify({
        status: "NOT_RUN",
        reason: "Docker daemon is unavailable.",
        checkedAt: new Date().toISOString(),
      }),
    );
    process.exitCode = 2;
    return;
  }

  const localImage = await docker(["image", "inspect", image]);
  if (localImage.code !== 0) {
    console.log(
      JSON.stringify({
        status: "NOT_RUN",
        reason: "Required PostgreSQL image is not available locally.",
        checkedAt: new Date().toISOString(),
      }),
    );
    process.exitCode = 2;
    return;
  }

  const container = `way2buy-backup-verify-${randomUUID().slice(0, 12)}`;
  const temporaryDirectory = await mkdtemp(
    path.join(tmpdir(), "way2buy-backup-"),
  );
  const environmentFile = path.join(temporaryDirectory, "container.env");
  const password = randomBytes(32).toString("hex");
  const key = randomBytes(32);
  let containerStarted = false;
  let phase = "starting isolated PostgreSQL";
  let failure: string | undefined;

  try {
    await writeFile(
      environmentFile,
      `POSTGRES_USER=postgres\nPOSTGRES_PASSWORD=${password}\nPOSTGRES_DB=postgres\n`,
      { encoding: "utf8", flag: "wx", mode: 0o600 },
    );
    const start = await docker([
      "run",
      "--detach",
      "--network",
      "none",
      "--name",
      container,
      "--env-file",
      environmentFile,
      image,
    ]);
    if (start.code !== 0) throw new Error();
    containerStarted = true;

    phase = "waiting for isolated PostgreSQL";
    let ready = false;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const probe = await docker([
        "exec",
        container,
        "pg_isready",
        "-U",
        "postgres",
      ]);
      if (probe.code === 0) {
        ready = true;
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    if (!ready) throw new Error();

    phase = "creating synthetic source data";
    const sourceDatabase = "way2buy_backup_source";
    const targetDatabase = "way2buy_backup_recovery_test";
    const createdSource = await docker([
      "exec",
      container,
      "createdb",
      "-U",
      "postgres",
      sourceDatabase,
    ]);
    const createdTable = await docker([
      "exec",
      container,
      "psql",
      "-v",
      "ON_ERROR_STOP=1",
      "-U",
      "postgres",
      "-d",
      sourceDatabase,
      "-c",
      `CREATE TABLE recovery_check (value text NOT NULL); INSERT INTO recovery_check VALUES ('${marker}');`,
    ]);
    if (createdSource.code !== 0 || createdTable.code !== 0) throw new Error();

    phase = "creating and encrypting synthetic backup";
    const dump = await docker([
      "exec",
      container,
      "pg_dump",
      "-U",
      "postgres",
      "--format=custom",
      "--no-owner",
      "--no-privileges",
      sourceDatabase,
    ]);
    if (dump.code !== 0 || dump.stdout.length === 0) throw new Error();
    const encrypted = encryptBackup(dump.stdout, key);
    const recovered = decryptBackup(encrypted, key);

    phase = "restoring to isolated recovery database";
    const createdTarget = await docker([
      "exec",
      container,
      "createdb",
      "-U",
      "postgres",
      targetDatabase,
    ]);
    if (createdTarget.code !== 0) throw new Error();
    const restored = await docker(
      [
        "exec",
        "-i",
        container,
        "pg_restore",
        "--no-owner",
        "--no-privileges",
        "--single-transaction",
        "--exit-on-error",
        "-U",
        "postgres",
        "-d",
        targetDatabase,
      ],
      recovered,
    );
    if (restored.code !== 0) throw new Error();

    phase = "verifying restored synthetic data";
    const verification = await docker([
      "exec",
      container,
      "psql",
      "-At",
      "-U",
      "postgres",
      "-d",
      targetDatabase,
      "-c",
      "SELECT value FROM recovery_check;",
    ]);
    if (verification.code !== 0 || verification.stdout.toString().trim() !== marker) {
      throw new Error();
    }

    console.log(
      JSON.stringify({
        status: "PASS",
        startedAt: startedAt.toISOString(),
        completedAt: new Date().toISOString(),
        durationMs: Number((performance.now() - monotonicStart).toFixed(2)),
        encryptedBytes: encrypted.length,
        result: "synthetic data restored and verified",
        containment: "isolated Docker network; no host port published",
      }),
    );
  } catch {
    failure = phase;
  } finally {
    key.fill(0);
    await rm(temporaryDirectory, { recursive: true, force: true });
    if (containerStarted) {
      const removed = await docker(["rm", "--force", container]);
      if (removed.code !== 0) failure = "isolated container cleanup";
    }
  }

  if (failure) {
    console.log(
      JSON.stringify({
        status: "FAIL",
        phase: failure,
        checkedAt: new Date().toISOString(),
      }),
    );
    process.exitCode = 1;
  }
}

main().catch(() => {
  console.error("Backup recovery verification could not complete.");
  process.exitCode = 1;
});
