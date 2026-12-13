"use client";

import { useEffect } from "react";

export default function CatalogError({
  error,
  reset: retry,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("galat katalog", error.digest);
  }, [error.digest]);

  return (
    <main className="route-state-demo" role="alert">
      <h1>Katalog gagal dimuat</h1>
      <p>Periksa koneksi Anda, lalu coba lagi.</p>
      <button className="button" onClick={retry} type="button">
        Coba lagi
      </button>
    </main>
  );
}
