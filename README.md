# Personalised print & gifts store

Next.js 16 (App Router, Cache Components) + TypeScript + Tailwind v4. Mobile-first.

```bash
npm install
npm run dev            # http://localhost:3000
npm run build && npm start
npm run photos         # (re)install the dummy stock photos into public/placeholders
```

## Rebrand in one place

| What | Where |
| --- | --- |
| Name, logo path, phone, WhatsApp number, email, address, socials, founded year, © year, trust/stat figures, shipping fees | `src/config/brand.ts` (every `TODO(brand)`) |
| Primary / accent colours | `src/app/globals.css` (`--color-brand*`, `--color-accent*`) |
| Fonts | `src/app/layout.tsx` |
| Logo file | `public/brand/logo.svg` |
| Product photos | `public/placeholders/<slug>-1..3.webp` (same filenames). Current ones are free Unsplash dummy photos — see `scripts/stock-photos.json` and `public/placeholders/CREDITS.md` |

## Catalogue

Typed data in `src/data/` — `categories.ts` (nav + homepage order) and `products.ts` (60 sample products). Add a product by adding an entry; pages, sitemap, search and filters pick it up automatically.

## Test-mode integrations (replace before launch)

- **Payments** — `src/app/api/payments/razorpay/*`. Put Razorpay **test** keys in `.env.local` (see `.env.example`); live keys are refused. Without keys, checkout shows a simulated payment sheet. The server re-prices the cart from catalogue data.
- **OTP login** — `src/lib/auth.ts`. No SMS is sent; the code is always `123456`.
- **Cart, account, orders, credits, addresses** — stored in the browser (`localStorage`); designs and their photos in IndexedDB (`src/lib/design-db.ts`). Move these to your backend (e.g. Supabase) and upload photos at checkout.
- **Delivery estimates / tracking** — demo logic in `src/lib/delivery.ts` and `src/lib/orders.ts`; swap for your courier's API. My Orders has a "Demo: mark as delivered" button for trying returns.
- **Contact form** — `src/components/layout/ContactForm.tsx` shows a success message only.
- **Terms / Privacy** — sample text; have it reviewed.

## Key components

`ProductCard`, `CategoryRail`, `Carousel`, `PriceTag`, `Badge`, `WhatsAppButton`, `StatCounter`, `TrustBadges` in `src/components/ui/`; the personalisation editor in `src/components/editor/`.
