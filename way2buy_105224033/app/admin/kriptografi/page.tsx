import { redirect } from "next/navigation";
import { manageCryptoKey } from "@/app/admin/kriptografi/actions";
import { listCryptoKeyVersions } from "@/lib/crypto/keyring";
import type { CryptoKeyMetadata } from "@/lib/crypto/keyring";
import { sesiWajib } from "@/lib/dal";
import { boleh } from "@/lib/otorisasi";

export const instant = false;

const statusMessages: Record<string, string> = {
  success: "Operasi pengelolaan kunci berhasil.",
  invalid: "ID kunci atau operasi tidak valid.",
  "not-found": "Versi kunci tidak ditemukan.",
  "keyfile-unavailable": "File private key tidak ditemukan di keyring server.",
  "keyfile-invalid": "File private key tidak valid.",
  "key-mismatch": "Private key tidak cocok dengan public key terdaftar.",
  revoked: "Kunci yang sudah dicabut tidak dapat diaktifkan kembali.",
  "active-key": "Rotasi kunci aktif sebelum mencabutnya.",
  "no-active-key": "Belum ada kunci aktif.",
  error: "Operasi gagal. Periksa log server.",
};

export default async function CryptoKeyAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const pengguna = await sesiWajib();
  if (!boleh(pengguna, "kriptografi:kunci:kelola")) {
    redirect("/dasbor");
  }

  const params = await searchParams;
  const statusMessage = params.status
    ? statusMessages[params.status]
    : undefined;

  let keys: CryptoKeyMetadata[] = [];
  let loadFailed = false;
  try {
    keys = await listCryptoKeyVersions();
  } catch {
    loadFailed = true;
    console.error("Daftar versi kunci tidak dapat dimuat.");
  }

  return (
    <main>
      <h1>Pengelolaan Kunci Kriptografi</h1>
      <p>
        Private key harus tersedia pada keyring server sebelum kunci
        diaktifkan. Aktivasi mengganti kunci aktif sebelumnya menjadi hanya
        dapat digunakan untuk dekripsi.
      </p>
      <p>
        Pencabutan bersifat permanen untuk dekripsi data menggunakan kunci
        tersebut. Pastikan data tidak lagi memerlukannya.
      </p>

      {statusMessage && <p role="status">{statusMessage}</p>}
      {loadFailed ? (
        <p role="alert">Daftar kunci tidak dapat dimuat saat ini.</p>
      ) : (
        <section aria-labelledby="key-list-heading">
          <h2 id="key-list-heading">Versi kunci terdaftar</h2>
          {keys.length === 0 ? (
            <p>Belum ada versi kunci yang terdaftar.</p>
          ) : (
            <ul>
              {keys.map((key) => (
                <li key={key.id}>
                  <strong>{key.id}</strong> — {key.status}
                  <form action={manageCryptoKey}>
                    <input name="keyId" type="hidden" value={key.id} />
                    {key.status !== "ACTIVE" &&
                      key.status !== "REVOKED" && (
                        <button name="operation" type="submit" value="activate">
                          Aktifkan / rotasi
                        </button>
                      )}
                    {key.status === "DECRYPT_ONLY" && (
                      <button name="operation" type="submit" value="revoke">
                        Cabut
                      </button>
                    )}
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
