import Link from "next/link";
import { FormDaftar } from "./form-daftar";

export default function DaftarPage() {
  return (
    <main className="auth-page">
      <section aria-labelledby="signup-title" className="auth-card">
        <Link className="brand" href="/">
          <span aria-hidden="true" className="brand__mark">
            w.
          </span>
          <span className="brand__name">
            way2buy<span className="brand__dot">.</span>
          </span>
        </Link>
        <span className="eyebrow">Mulai perjalananmu</span>
        <h1 id="signup-title">Buat akun Way2Buy</h1>
        <p className="auth-description">
          Daftar untuk menemukan produk lokal dari berbagai penjuru Indonesia.
        </p>
        <FormDaftar />
      </section>
    </main>
  );
}
