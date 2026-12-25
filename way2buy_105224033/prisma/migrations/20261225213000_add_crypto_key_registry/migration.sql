CREATE TYPE "CryptoKeyStatus" AS ENUM ('ACTIVE', 'DECRYPT_ONLY', 'REVOKED');

CREATE TABLE "CryptoKeyVersion" (
    "id" TEXT NOT NULL,
    "publicKey" TEXT NOT NULL,
    "status" "CryptoKeyStatus" NOT NULL DEFAULT 'DECRYPT_ONLY',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "activatedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "CryptoKeyVersion_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CryptoKeyVersion_status_idx"
    ON "CryptoKeyVersion"("status");

CREATE UNIQUE INDEX "CryptoKeyVersion_single_active_idx"
    ON "CryptoKeyVersion"("status")
    WHERE "status" = 'ACTIVE';
