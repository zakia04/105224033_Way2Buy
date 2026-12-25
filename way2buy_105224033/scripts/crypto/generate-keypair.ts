import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { generateX25519KeyPair } from "@/lib/crypto/hybrid";

async function main() {
  const configuredDirectory = process.env.WAY2BUY_X25519_KEYRING_DIR?.trim();
  const directory = path.resolve(configuredDirectory || ".lab/crypto-keys");
  const keyId = `x25519-${randomBytes(12).toString("hex")}`;
  const { privateKeyPem, publicKeyPem } = generateX25519KeyPair();

  await mkdir(directory, { recursive: true, mode: 0o700 });
  await writeFile(path.join(directory, `${keyId}.pem`), privateKeyPem, {
    encoding: "utf8",
    flag: "wx",
    mode: 0o600,
  });
  await writeFile(
    path.join(directory, `${keyId}.public.pem`),
    publicKeyPem,
    {
      encoding: "utf8",
      flag: "wx",
      mode: 0o644,
    },
  );

  console.log(`Keypair X25519 dibuat. ID: ${keyId}`);
  console.log("Private key disimpan pada keyring server-side yang dikonfigurasi.");
}

main().catch(() => {
  console.error("Pembangkitan keypair gagal. Periksa direktori keyring.");
  process.exitCode = 1;
});
