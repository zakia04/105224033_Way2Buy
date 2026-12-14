import { Suspense } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { sesiWajib, ambilSesi } from "@/lib/dal";
import { daftarItemMilik } from "@/lib/layanan/item";
import { FormBuatItem } from "./form-buat-item";
import { FormHapusItem } from "./form-hapus-item";

export default function DasborPage() {
  return (
    <Suspense fallback={<main className="page-main auth-dashboard" />}>
      <DasborKonten />
    </Suspense>
  );
}

async function DasborKonten() {
  const p = await sesiWajib();
  const [session, items] = await Promise.all([
    ambilSesi(),
    daftarItemMilik(p),
  ]);

  return (
    <>
      <SiteHeader activePath="/" />
      <main className="page-main auth-dashboard">
        <span className="eyebrow">Ruang pribadimu</span>
        <h1>Halo, {session?.user.name ?? "Pengguna"}.</h1>
        <p>Peran: {p.peran}</p>
        <section aria-labelledby="owned-items-heading">
          <h2 id="owned-items-heading">Item dalam cakupanmu</h2>
          {items.length === 0 ? (
            <p>Belum ada item untuk ditampilkan.</p>
          ) : (
            <ul>
              {items.map((item) => (
                <li key={item.id}>
                  {item.name} — {item.origin}{" "}
                  <FormHapusItem id={item.id} />
                </li>
              ))}
            </ul>
          )}
        </section>
        <section aria-labelledby="create-item-heading">
          <h2 id="create-item-heading">Tambah item</h2>
          <FormBuatItem />
        </section>
      </main>
    </>
  );
}
