// Read-only production smoke test untuk Way2Buy (Modul 13).
// TIDAK melakukan operasi create/update/delete terhadap database produksi.
//
// Penggunaan:
//   node scripts/smoke-test.mjs https://domain-produksi-anda.example

const rawUrl = process.argv[2] ?? process.env.SMOKE_TEST_URL;
if (!rawUrl) {
  console.error("Penggunaan: node scripts/smoke-test.mjs <https://domain-produksi>");
  process.exit(1);
}

let parsed;
try {
  parsed = new URL(rawUrl);
} catch {
  console.error("URL produksi tidak valid.");
  process.exit(1);
}

const httpsOrigin = `https://${parsed.host}`;
const httpOrigin = `http://${parsed.host}`;
const results = [];

function catat(nama, status, detail) {
  results.push({ nama, status, detail });
  console.log(`[${status}] ${nama} — ${detail}`);
}

async function main() {
  // 1. Cek redirect HTTP -> HTTPS (tanpa mengikuti redirect otomatis)
  try {
    const res = await fetch(`${httpOrigin}/`, { redirect: "manual" });
    const location = res.headers.get("location") ?? "";
    const ok = [301, 302, 307, 308].includes(res.status) && location.startsWith("https://");
    catat("HTTP -> HTTPS redirect", ok ? "PASS" : "FAIL", `HTTP ${res.status} Location: ${location || "(kosong)"}`);
  } catch (error) {
    catat("HTTP -> HTTPS redirect", "FAIL", error instanceof Error ? error.name : "UnknownError");
  }

  // 2. Cek HTTPS halaman utama & security headers
  try {
    const res = await fetch(`${httpsOrigin}/`, { redirect: "manual" });
    catat("HTTPS respons utama", res.status === 200 ? "PASS" : "FAIL", `HTTP ${res.status}`);

    const hsts = res.headers.get("strict-transport-security");
    const xcto = res.headers.get("x-content-type-options");
    const xfo = res.headers.get("x-frame-options");
    const csp = res.headers.get("content-security-policy");
    const refPolicy = res.headers.get("referrer-policy");
    const headerSummary = [
      `HSTS=${hsts ? "ada" : "tidak"}`,
      `X-Content-Type-Options=${xcto ?? "tidak"}`,
      `X-Frame-Options=${xfo ?? "tidak"}`,
      `CSP=${csp ? "ada" : "tidak"}`,
      `Referrer-Policy=${refPolicy ?? "tidak"}`,
    ].join(", ");
    catat("Header keamanan", hsts || xcto || csp ? "PASS" : "FAIL", headerSummary);

    const setCookie = res.headers.get("set-cookie");
    if (setCookie) {
      const hasSecure = /;\s*secure\b/i.test(setCookie);
      const hasHttpOnly = /;\s*httponly\b/i.test(setCookie);
      catat(
        "Atribut cookie HTTPS",
        hasSecure && hasHttpOnly ? "PASS" : "FAIL",
        `Secure=${hasSecure}, HttpOnly=${hasHttpOnly}`,
      );
    } else {
      catat(
        "Atribut cookie HTTPS",
        "NOT_RUN",
        "Respons GET / tidak mengirim Set-Cookie; verifikasi manual saat login HTTPS.",
      );
    }
  } catch (error) {
    catat("HTTPS respons utama", "FAIL", error instanceof Error ? error.name : "UnknownError");
  }

  // 3. Cek /api/health (read-only)
  try {
    const res = await fetch(`${httpsOrigin}/api/health`, { headers: { Accept: "application/json" } });
    const cacheControl = res.headers.get("cache-control") ?? "";
    const body = await res.json().catch(() => ({}));
    const ok = res.status === 200 && body?.status === "ok" && cacheControl.includes("no-store");
    catat(
      "Health check /api/health",
      ok ? "PASS" : "FAIL",
      `HTTP ${res.status}, status=${body?.status ?? "?"}, Cache-Control=${cacheControl || "(kosong)"}`,
    );
  } catch (error) {
    catat("Health check /api/health", "FAIL", error instanceof Error ? error.name : "UnknownError");
  }

  // 4. Cek endpoint terlindungi menolak tanpa sesi (read-only GET)
  try {
    const res = await fetch(`${httpsOrigin}/api/v1/pengguna`, { headers: { Accept: "application/json" } });
    catat(
      "Proteksi /api/v1/pengguna tanpa sesi",
      res.status === 401 ? "PASS" : "FAIL",
      `HTTP ${res.status}`,
    );
  } catch (error) {
    catat(
      "Proteksi /api/v1/pengguna tanpa sesi",
      "FAIL",
      error instanceof Error ? error.name : "UnknownError",
    );
  }

  const adaGagal = results.some((r) => r.status === "FAIL");
  process.exitCode = adaGagal ? 1 : 0;
}

main();
