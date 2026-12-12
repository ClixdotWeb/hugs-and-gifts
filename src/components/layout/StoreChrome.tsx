/**
 * The storefront's header, page frame and footer. The dashboard (/admin) uses its own full screen:
 * its layout marks the page with [data-admin-root] and globals.css hides the store's chrome then
 * (done in CSS so the root layout needs no runtime path and every page can still be prerendered).
 */
export function StoreChrome({ header, footer, children }: { header: React.ReactNode; footer: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      <div className="store-only contents">{header}</div>
      {/* Full-bleed white page; the floating nav pill overlaps the top of the first section. */}
      <main id="main" className="store-main -mt-[4.25rem] w-full flex-1 sm:-mt-[4.5rem]">
        <div className="store-frame min-h-[60vh] overflow-clip bg-white pb-6 pt-[4.75rem] sm:pb-10 sm:pt-[5.25rem]">{children}</div>
      </main>
      <div className="store-only contents">{footer}</div>
    </>
  );
}
