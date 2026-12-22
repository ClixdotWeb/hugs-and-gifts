/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  BRAND CONFIG — the one file to edit when you rebrand.
 *  Every value marked  // TODO(brand)  is a stand-in for something the brief
 *  left as a placeholder ([BRAND], [hex], [year], [number], [fill in] …).
 *  Colours are also mirrored as CSS variables in src/app/globals.css.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export const brand = {
  name: "Hugs & Gifts", // TODO(brand): [BRAND]
  shortName: "H&G", // TODO(brand)
  tagline: "Your moments, beautifully made.",
  logo: "/brand/logo-no-tm.png", // your logo without the TM (trimmed, transparent copy of public/pictures/logo.png)
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  colors: {
    primary: "#3d7bbf", // TODO(brand): primary [hex] (also --color-brand in globals.css)
    accent: "#B9D8F3", // TODO(brand): accent [hex] (also --color-accent in globals.css)
  },
  fonts: {
    heading: "Fraunces", // matches the logo; one typeface site-wide, set in src/app/layout.tsx
    body: "Fraunces",
  },
  foundedYear: 2016, // TODO(brand): [year]
  copyrightYear: 2026, // TODO(brand): © [year]
  phone: "+91 90000 00000", // TODO(brand)
  phoneHref: "tel:+919000000000", // TODO(brand)
  whatsappNumber: "919000000000", // TODO(brand): wa.me/[number] — digits only, with country code
  email: "hello@example.com", // TODO(brand)
  address: "Unit 4, Sample Industrial Estate, Bengaluru 560001", // TODO(brand)
  social: {
    instagram: "https://instagram.com/", // TODO(brand)
    facebook: "https://facebook.com/", // TODO(brand)
    youtube: "https://youtube.com/", // TODO(brand)
    pinterest: "https://pinterest.com/", // TODO(brand)
  },
  /** Homepage trust strip — "Use my own figures: [fill in]" */
  trust: {
    photosPrinted: "2 Million+", // TODO(brand)
  },
  /** Homepage stats band — "Use my own numbers: [fill in]" */
  stats: [
    { label: "Happy customers", value: 250000, suffix: "+" }, // TODO(brand)
    { label: "Google reviews", value: 12000, suffix: "+" }, // TODO(brand)
    { label: "Products delivered", value: 800000, suffix: "+" }, // TODO(brand)
    { label: "5-star ratings", value: 95, suffix: "%" }, // TODO(brand)
  ],
  freeShippingThreshold: 499,
  shippingFee: 59,
  expressFee: 99,
  codFee: 39,
} as const;

export const whatsappLink = (message: string) =>
  `https://wa.me/${brand.whatsappNumber}?text=${encodeURIComponent(message)}`;
