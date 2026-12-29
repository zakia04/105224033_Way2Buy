import { existsSync } from "node:fs";
import { resolve } from "node:path";

const envTest = resolve(process.cwd(), ".env.test");
if (!existsSync(envTest)) {
  console.error("Berkas .env.test tidak ditemukan.");
  process.exit(1);
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL wajib tersedia di .env.test.");
  process.exit(1);
}

try {
  const databaseName = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
  if (!databaseName.includes("_uji")) {
    console.error("DATABASE_URL harus mengarah ke basis data yang namanya memuat _uji.");
    process.exit(1);
  }
} catch {
  console.error("DATABASE_URL tidak memiliki format URL yang valid.");
  process.exit(1);
}
