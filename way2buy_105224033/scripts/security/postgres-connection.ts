export interface PostgreSqlConnection {
  database: string;
  host: string;
  port: string;
  env: NodeJS.ProcessEnv;
}

export function parsePostgreSqlConnection(
  connectionString: string,
): PostgreSqlConnection {
  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error("PostgreSQL connection URL is invalid.");
  }

  if (url.protocol !== "postgresql:" && url.protocol !== "postgres:") {
    throw new Error("PostgreSQL connection URL is invalid.");
  }
  const database = decodeURIComponent(url.pathname.replace(/^\//, ""));
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (!database || !host || !url.username) {
    throw new Error("PostgreSQL connection URL is incomplete.");
  }

  const env: NodeJS.ProcessEnv = {
    NODE_ENV: process.env.NODE_ENV ?? "production",
  };
  for (const [name, value] of Object.entries(process.env)) {
    if (
      value !== undefined &&
      /^(?:path|systemroot|windir|pathext|temp|tmp|home|pgssl(?:rootcert|cert|key|crl))$/i.test(
        name,
      )
    ) {
      env[name] = value;
    }
  }

  return {
    database,
    host,
    port: url.port || "5432",
    env: {
      ...env,
      PGHOST: host,
      PGPORT: url.port || "5432",
      PGDATABASE: database,
      PGUSER: decodeURIComponent(url.username),
      PGPASSWORD: decodeURIComponent(url.password),
      PGSSLMODE: url.searchParams.get("sslmode") ?? "prefer",
      PGCONNECT_TIMEOUT: url.searchParams.get("connect_timeout") ?? "10",
    },
  };
}
