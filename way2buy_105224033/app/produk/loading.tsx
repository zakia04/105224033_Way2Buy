export default function Loading() {
  return (
    <main aria-busy="true" className="page-main">
      <p className="sr-only">Memuat katalog…</p>
      <section aria-hidden="true" className="page-intro">
        <div className="h-3 w-36 animate-pulse rounded bg-neutral-200" />
        <div className="mt-5 h-12 w-3/4 animate-pulse rounded bg-neutral-200" />
        <div className="mt-4 h-4 w-full animate-pulse rounded bg-neutral-200" />
        <div className="mt-2 h-4 w-2/3 animate-pulse rounded bg-neutral-200" />
      </section>
      <section aria-hidden="true" className="catalog-section">
        <div className="mb-6 h-7 w-56 animate-pulse rounded bg-neutral-200" />
        <div className="product-grid">
          {Array.from({ length: 6 }, (_, index) => (
            <article
              className="product-card animate-pulse"
              key={index}
            >
              <div className="product-card__image-wrap bg-neutral-200" />
              <div className="product-card__body">
                <div className="h-3 w-1/3 rounded bg-neutral-200" />
                <div className="mt-4 h-5 w-3/4 rounded bg-neutral-200" />
                <div className="mt-3 h-4 w-full rounded bg-neutral-200" />
                <div className="mt-2 h-4 w-2/3 rounded bg-neutral-200" />
                <div className="mt-5 h-8 w-1/2 rounded bg-neutral-200" />
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
