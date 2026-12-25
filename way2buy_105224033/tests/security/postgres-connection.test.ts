import { afterEach, describe, expect, it, vi } from "vitest";
import { parsePostgreSqlConnection } from "@/scripts/security/postgres-connection";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("parser URL PostgreSQL untuk utilitas backup", () => {
  it("memisahkan parameter koneksi tanpa mewariskan secret aplikasi", () => {
    vi.stubEnv("DATABASE_URL", "postgresql://unrelated:secret@host/db");
    vi.stubEnv("BETTER_AUTH_SECRET", "synthetic-auth-secret");
    vi.stubEnv("WAY2BUY_BACKUP_ENCRYPTION_KEY", "synthetic-backup-key");

    const connection = parsePostgreSqlConnection(
      "postgresql://operator:synthetic-password@127.0.0.1:5433/way2buy_test?sslmode=require",
    );

    expect(connection).toMatchObject({
      database: "way2buy_test",
      host: "127.0.0.1",
      port: "5433",
    });
    expect(connection.env).toMatchObject({
      PGHOST: "127.0.0.1",
      PGPORT: "5433",
      PGDATABASE: "way2buy_test",
      PGUSER: "operator",
      PGPASSWORD: "synthetic-password",
      PGSSLMODE: "require",
    });
    expect(connection.env.DATABASE_URL).toBeUndefined();
    expect(connection.env.BETTER_AUTH_SECRET).toBeUndefined();
    expect(connection.env.WAY2BUY_BACKUP_ENCRYPTION_KEY).toBeUndefined();
  });

  it("menerima alamat IPv6 loopback sebagai host lokal", () => {
    expect(
      parsePostgreSqlConnection(
        "postgresql://operator:synthetic-password@[::1]:5432/way2buy_restore_test",
      ),
    ).toMatchObject({
      host: "::1",
      database: "way2buy_restore_test",
    });
  });

  it("menolak skema dan URL yang bukan PostgreSQL", () => {
    expect(() =>
      parsePostgreSqlConnection("https://operator@localhost/database"),
    ).toThrow("PostgreSQL connection URL is invalid.");
  });
});
