import { Suspense } from "react";
import Link from "next/link";
import { ambilSesi } from "@/lib/dal";
import { TombolKeluar } from "@/components/TombolKeluar";

interface SiteHeaderProps {
  activePath: "/" | "/produk" | "/tentang" | "/titip";
}

const navigation = [
  { href: "/", label: "Beranda", shortLabel: "Beranda" },
  { href: "/produk", label: "Jelajahi produk", shortLabel: "Produk" },
  { href: "/tentang", label: "Tentang", shortLabel: "Tentang" },
  { href: "/titip", label: "Cara titip", shortLabel: "Titip" },
] as const;

export function SiteHeader({ activePath }: SiteHeaderProps) {
  return (
    <Suspense
      fallback={
        <header className="site-header">
          <div className="site-header__inner">
            <Link className="brand" href="/">
              <span aria-hidden="true" className="brand__mark">
                w.
              </span>
              <span className="brand__name">
                way2buy<span className="brand__dot">.</span>
              </span>
            </Link>
          </div>
        </header>
      }
    >
      <SiteHeaderContent activePath={activePath} />
    </Suspense>
  );
}

async function SiteHeaderContent({ activePath }: SiteHeaderProps) {
  const session = await ambilSesi();

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link className="brand" href="/">
          <span aria-hidden="true" className="brand__mark">
            w.
          </span>
          <span className="brand__name">
            way2buy<span className="brand__dot">.</span>
          </span>
        </Link>
        <nav aria-label="Navigasi utama" className="site-nav">
          {navigation.map((item) => (
            <Link
              aria-current={activePath === item.href ? "page" : undefined}
              className={`site-nav__link${activePath === item.href ? " site-nav__link--active" : ""}`}
              href={item.href}
              key={item.href}
            >
              <span className="site-nav__label--desktop">{item.label}</span>
              <span className="site-nav__label--mobile">{item.shortLabel}</span>
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          {session ? (
            <div className="user-badge-group">
              <span
                className="user-badge"
                title={`${session.user.name} (${session.user.role ?? "PENGGUNA"})`}
              >
                👤 {session.user.name}
              </span>
              <TombolKeluar />
            </div>
          ) : (
            <Link
              className="button button--small button--outline btn-auth"
              href="/masuk"
            >
              Daftar / Masuk
            </Link>
          )}
          <Link className="button button--small header-cta" href="/titip">
            Mulai titip <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
