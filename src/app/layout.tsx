import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Fraunces } from "next/font/google";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { getMenu } from "@/components/layout/menu-data";
import { StoreChrome } from "@/components/layout/StoreChrome";
import { brand } from "@/config/brand";
import "./globals.css";

// One typeface for the whole site, matching the logo: a heavy, soft old-style serif with ball terminals.
// Variable weight + optical size, so small text stays sturdy and big headings get the logo's chunkiness.
const brandFont = Fraunces({
  variable: "--font-brand",
  subsets: ["latin"],
  axes: ["opsz", "SOFT"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(brand.siteUrl),
  title: {
    default: `${brand.name} — Personalised Photo Gifts & Prints`,
    template: `%s | ${brand.name}`,
  },
  description:
    "Personalised photo frames, canvas prints, mugs, phone cases, albums and gifts — designed by you in minutes, printed with care and delivered across India.",
  applicationName: brand.name,
  openGraph: { type: "website", siteName: brand.name, locale: "en_IN" },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/favicon.ico" },
};

export const viewport: Viewport = {
  themeColor: brand.colors.primary,
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const menu = await getMenu();
  const orgLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: brand.name,
    url: brand.siteUrl,
    logo: `${brand.siteUrl}${brand.logo}`,
    foundingDate: String(brand.foundedYear),
    contactPoint: { "@type": "ContactPoint", telephone: brand.phone, contactType: "customer service", areaServed: "IN" },
    sameAs: Object.values(brand.social),
  };
  return (
    <html lang="en-IN" className={`${brandFont.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <StoreChrome
          header={
            // the header reads the current path; pages with runtime-only addresses (the dashboard's editor) stream it in
            <>
              <AnnouncementBar />
              <Suspense fallback={null}>
                <Header menu={menu} />
              </Suspense>
            </>
          }
          footer={<Footer />}
        >
          {children}
        </StoreChrome>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }} />
      </body>
    </html>
  );
}
