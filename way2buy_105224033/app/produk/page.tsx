
import { Suspense } from "react";
import { connection } from "next/server";
import { DatabaseUnavailable } from "@/components/features/system/DatabaseUnavailable";
import { getPrismaDatabaseError } from "@/lib/prisma-database-error";
import { ProductsPage } from "../../components/features/products/ProductsPage";
import { daftarProdukPublik } from "@/lib/layanan/produk";

export default function ProductsRoute() {
  return (
    <Suspense fallback={<p>Memuat katalog...</p>}>
      <ProductsData />
    </Suspense>
  );
}

async function loadProducts() {
  try {
    return {
      kind: "success" as const,
      data: await daftarProdukPublik(),
    };
  } catch (error: unknown) {
    const databaseError = getPrismaDatabaseError(error);

    if (!databaseError) {
      throw error;
    }

    console.error("Gagal memuat katalog:", databaseError.code);

    return {
      kind: "error" as const,
      databaseError,
    };
  }
}

async function ProductsData() {
  // Tunggu sampai ada permintaan dari browser.
  // Database tidak diakses saat proses build.
  await connection();

  const result = await loadProducts();

  if (result.kind === "error") {
    return <DatabaseUnavailable {...result.databaseError} />;
  }

  return (
    <ProductsPage
      products={result.data.items}
      diambilPada={result.data.diambilPada}
    />
  );
}
