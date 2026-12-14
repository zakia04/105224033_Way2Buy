import Link from "next/link";
import { FormMasuk } from "./form-masuk";

export default function MasukPage() {
  return (
    <main className="auth-page">
      <section aria-labelledby="login-title" className="auth-card">
        <Link className="brand" href="/">
          <span aria-hidden="true" className="brand__mark">
            w.
          </span>
          <span className="brand__name">
            way2buy<span className="brand__dot">.</span>
          </span>
        </Link>
        <span className="eyebrow">Senang bertemu lagi</span>
        <h1 id="login-title">Masuk ke akunmu</h1>
        <p className="auth-description">
          Masuk untuk melanjutkan perjalanan produk lokalmu.
        </p>
        <FormMasuk />
      </section>
    </main>
  );
}
