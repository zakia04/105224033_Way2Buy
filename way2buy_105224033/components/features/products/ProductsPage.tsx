import { Suspense } from "react";
import { KartuCuaca } from "@/components/KartuCuaca";
import { ProductCatalog } from "./ProductCatalog";
import { SiteFooter } from "../../layout/SiteFooter";
import { SiteHeader } from "../../layout/SiteHeader";
import type { Product } from "../../../lib/catalog/products";

export function ProductsPage({
  products,
  diambilPada,
}: {
  products: Product[];
  diambilPada: string;
}) {
  return (
    <>
      <a className="skip-link" href="#main-content">
        Lewati ke konten utama
      </a>
      <SiteHeader activePath="/produk" />
      <main className="page-main" id="main-content">
        <section aria-labelledby="catalog-heading" className="page-intro">
          <span className="eyebrow">Pasar lokal, satu tempat</span>
          <h1 className="text-balance" id="catalog-heading">
            Temukan cerita
            <br />
            di setiap <span>produk.</span>
          </h1>
          <p>
            Jelajahi rasa dan karya dari penjuru Indonesia. Ketik nama produk
            atau daerah asal untuk menemukan yang kamu cari.
          </p>
          <p>
            Data diambil pukul{" "}
            {new Date(diambilPada).toLocaleTimeString("id-ID", {
              timeZone: "Asia/Jakarta",
            })}{" "}
            WIB
          </p>
          <Suspense fallback={<p role="status">Memuat suhu kampus…</p>}>
            <KartuCuaca />
          </Suspense>
        </section>
        <section
          aria-labelledby="product-list-heading"
          className="catalog-section"
        >
          <ProductCatalog products={products} />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
