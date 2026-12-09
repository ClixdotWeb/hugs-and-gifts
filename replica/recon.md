# Recon: PrintShoppy custom photo collage frame (product page + studio)

Scope: one product page, https://www.printshoppy.com/photo-collage-frames/custom-photo-collage-frame,
web (desktop + mobile). Goal: match its features and flow in the Hugs & Gifts configurator with our
own branding, copy and assets. Read on 2026-12-09 from the public page only (no login, no upload).
Screenshots in `replica/screens/` are reference only and are git-ignored.

## Sources

| source | url | notes |
| --- | --- | --- |
| product page | https://www.printshoppy.com/photo-collage-frames/custom-photo-collage-frame | page shell, trust blocks, Google reviews feed, FAQ, footer |
| studio (embedded) | studio.printshoppy.com/studio/collage/app/ (iframe on the page) | the 2-step design + size/finish editor |

## Screens

| ID | screen | how you get there | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Design (step 1 of 2) | the product URL opens straight into it | build the collage | back, undo, redo, Shuffle, frame canvas, dock (Photos, Layout, Style, Text), CTA "Add your photos · from ₹399" | sample photos, own photos, panel open |
| S02 | Photos panel | dock → Photos | add 2–25 photos | upload button, hint "nothing is uploaded until basket" | empty (samples showing) |
| S03 | Layout panel | dock → Layout | shape, photo count, layout | Portrait/Landscape/Square, − n + stepper, Rearrange, Best photo big, 8–9 named layouts | 6 photos |
| S04 | Style panel | dock → Style | gaps, border, background | None/Thin/Wide, None/Slim/Wide, 3 swatches + custom colour | default Thin / None / white |
| S05 | Text panel | dock → Text | title on the frame | title, optional second line, 6 fonts, Top/Bottom, Suggest a title | empty |
| S06 | Photo tools | tap a photo | adjust one photo | Change photo, Crop, Filters, Adjust (brightness, contrast, saturation), rotate, Fit/Fill, "Apply & Next" | — |
| S07 | Resume design dialog | reopen with an unfinished design | continue or restart | Start Fresh, Resume Design | — |
| S08 | Size & finish (step 2 of 2) | CTA from S01 | pick finish, size, qty, add to cart | On a wall / 3D toggle, finish tiles, size cards, orientation, feature strip, price, qty, ADD TO CART | (spec supplied by the user earlier) |
| S09 | Free gift upsell | after add to cart | pick a free gift | gift list, countdown, decline confirm | — |
| S10 | Page blocks below the studio | scroll | trust + support | pincode check, how we ship, trust strip, Google reviews, about/FAQ tabs, promise strip | — |

## Flows

```
F01 Shopper designs a collage and adds it to the cart
    S01 (samples) -> S02 add photos -> S03/S04/S05 optional -> S06 adjust a photo -> S08 size & finish -> cart
    happy path: about 4 clicks (add photos, Next, pick size, Add to cart)
    edge: low-resolution photo, fewer photos than slots, more photos than slots, text too long
F02 Shopper comes back later
    S01 -> S07 Resume design -> S01 with their photos and layout
F03 Shopper explores layouts without uploading
    S01 swipe beside the frame / Shuffle -> every layout with sample photos
```

## Components

Segmented control (gaps, border, place, fit/fill), stepper, layout thumbnail, font tile, colour swatch,
slider with −/+ nudges, bottom dock with tool tabs, price CTA, coach-mark tooltip ("Got it"),
confirm dialog, finish tile, size card with check badge, 3D viewer, wall preview.

## Data model (inferred)

```
Design   shape, orientation, layout_id, gap, border, background, title{text, sub, font, place},
         slots[{photo_id, zoom, rotation, offset, brightness, contrast, saturation, fit}]
         evidence: S03–S06 controls. confidence: high (client-side state)
Draft    the Design + its photos, kept on the device until added to the basket
         evidence: S07 + "Nothing is uploaded until you add it to the basket". confidence: medium
```

## Cannot / will not clone

- PrintShoppy name, logo, copy, photos and review feed (theirs). We use our own.
- Free-gift upsell (S09) and the 10% cashback: business decisions, not built.
- Google reviews count and badge: needs our own Google Business profile.

## Size

S. One page, 9 screens, 3 flows. Hardest parts: the 3D viewer, keeping photo quality through
rendering, and saving drafts with full-size photos on the device.

## Product types across the site (read 2026-12-09)

One product page per type, read one at a time from public pages (screens in `replica/screens/types/`).
The reference does not give every product the same page; each type gets only the options that matter to it.

| type | reference page | what it offers | our profile (`src/data/product-profiles.ts`) |
| --- | --- | --- | --- |
| Wall prints (acrylic, canvas, frames, collage) | /photo-collage-frames/custom-photo-collage-frame | studio: layouts, style, text; Size & finish with finishes, On a wall, 3D | `wall`: unchanged, full studio |
| Mug | /photo-mugs/3-pic-upload-design-… | 1–4 photo slots, Preview, mug colour (9), qty | `mug`: up to 4 photos, mug colour (inside & handle), 11/15 oz, Product + 3D mug |
| Cushion | /photo-pillow/custom-photo-magic-pillow | photo, pillow colour (Gold, Red, White), qty | `cushion`: back colour, sizes, up to 4 photos |
| T-shirt | /clothing/custom-women-tshirts/… | photo, sizes S–XXL, size chart, 18 colours | `apparel`: one photo + text, colours, S–XXL, size chart |
| Phone case | /custom-mobile-cases/apple/apple-iphone-15 | brand → model, soft or glass case, designs | `phone`: one photo + text, phone model list |
| Keychain | /custom-photo-key-chains/photo-key-chains | shape picker, front and back printed, Buy 1 Get 1 | `keychain`: one photo + text, back of keychain (same photo / plain) |
| Photo book | /custom-photobooks/…/love-without-limits-photo-album | book size, paper, pages (24 included, ₹30 per extra page), free glossy lamination | `book`: book size, pages (+₹30 each), paper (+₹150 matte) |
| Photo lamp | /photo-lamp/customized-photo-lamp | demo video gallery, price, Customise now, specifications | `lamp`: one photo, simple review |
| Classic frame | /classic-photo-frame/custom-classic-photo-frame | demo video, Customise now, spec blocks (lamination, hanging clamp) | covered by `wall` |
| Acrylic photo stand | /photo-stands/acrylic-photo-stand | shape → design gallery → upload | `desk-acrylic`: one photo, Product + 3D acrylic |
| Mouse pad, magnets, coasters… | /mouse-pad/custom-photo-mousepad | photo, price, add to cart | `simple`: one photo, review |

Not built: brand → model drill-down for phones (we list five models), keychain shape gallery and two
different photos front/back, phone case material choice (we sell each material as its own product),
themed design galleries per product, and demo videos (need our own footage).

## Homepage sections (read 2026-12-09, screens in `replica/screens/home/`)

| # | reference section | ours |
| --- | --- | --- |
| 1 | Scrolling trust strip (est., photos printed, premium materials, pro printing) | `TrustTicker` (added) |
| 2 | "Products, Perfectly Personalized For You" + big search | `SearchBand` (added) |
| 3 | Popular Products (6 type tiles) | CategoryRail tiles, same six first |
| 4 | New In | CategoryRail |
| 5 | One tinted panel per category (10), grid of type tiles with "From ₹X" | `CategoryShowcase` (added): 6 across on desktop, swipe row on phones |
| 6 | "Find the perfect gift" banner → gift finder | EnvelopeReveal → /gift-finder |
| 7 | Three service icons | ServiceHighlights |
| 8 | Our Vision + "We are homegrown" stats card | Vision + StatsBand + BrandStory |
| 9 | "Need bulk quantities?" contact | BulkOrders |
| 10 | Footer: trust strip, follow us, phone/WhatsApp, secure payments, link columns | Footer (already has all of these) |

## Product types the reference sells that we don't (yet)

Wall: acrylic wall clocks, hearts-effect / glitter / glossy / matte / aluminium frames, nameplates, royal
nameplates, acrylic photo cutouts, transparent acrylic frames, extra-large acrylics, creative acrylic
wall art (letters), shaped acrylic frames.
Desk: miniature photo stands, hanging photo stands, phone stands, illusion lamps.
Albums: snapbooks.
Home: phone charging holders, luggage tags, sippers.
Fashion: camera film-roll keychains, photo bracelets, name pen & keychain set, adult clothing.
Kids: acrylic writing pads.
Business: prescription pads, bill books, cash receipts, payment vouchers, envelopes, logo badges,
polo T-shirts, premium metal keychains.
About 35 types; each needs our own product photos and a feature profile.

### Added 2026-12-09
All the types above are now products (97 in total), each with options suited to it
(`src/data/product-profiles.ts`): frame colour / edge for the styled frames, clock hands, nameplate
plate, cutout display, mirror finish for monograms, light colour for illusion lamps, chain colour for
bracelets, badge back, metal keychain finish, ornament ribbon, copies for bill/receipt/voucher books,
paper for pads and envelopes, calendar start month, polo colours and sizes. Images are drawn by
`scripts/draw-catalogue.mjs` with our sample photos; replace them with real photography.

## Product details & category pages (read 2026-12-09, screens in `replica/screens/details/`)

- Product pages carry a **Product Details** section: alternating rows of a large photo and a soft card
  (title + one or two sentences), e.g. pencils: smooth & dark, matte grip, triangular shape, colours,
  eraser & sharpener; pens: metal body & finish, ball point; magnets: print quality, strong magnets,
  shapes; lamps: 3-layer design, light; frames: glossy lamination, hanging clamp.
  Ours: `src/data/product-details.ts` + `ProductDetailRows`, on every product page, with our own photos.
- Product pages show **Buy more, save more** price tiers near the top. Ours: from `bulkTiers`.
- Fridge magnet page: one photo per magnet, shapes, tiered prices, "Questions, answered".
  Ours: new `acrylic-photo-fridge-magnet` (square / round / heart, 2.5 or 3.5 in) and a richer
  /collections/fridge-magnets (tiers, shape showcase, product details, FAQs).
- Category pages: title, tile grid with "From ₹X", then promise cards + numbers. Ours keeps the banner
  and filters and adds `PromiseStrip`.
- All drawn placeholder images were replaced with free Unsplash/Pexels photos (scripts/stock-photos.json).
