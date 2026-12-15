import Link from "next/link";
import { Lock, Mail, Phone } from "lucide-react";
import { brand, whatsappLink } from "@/config/brand";
import { NewsletterForm } from "./NewsletterForm";
import { getCatalog } from "@/lib/catalog";
import {
  FacebookIcon,
  InstagramIcon,
  PaymentChips,
  PinterestIcon,
  WhatsAppIcon,
  YoutubeIcon,
} from "@/components/ui/BrandIcons";

const columns = [
  {
    title: "Know Us",
    links: [
      { href: "/about", label: "About Us" },
      { href: "/terms", label: "Terms & Conditions" },
      { href: "/privacy", label: "Privacy Policy" },
    ],
  },
  {
    title: "Support",
    links: [
      { href: "/contact", label: "Contact Us" },
      { href: "/track-order", label: "Track Order" },
      { href: "/account/returns", label: "Return Order" },
      { href: "/faqs", label: "FAQs" },
    ],
  },
  {
    title: "FAQs",
    links: [
      { href: "/faqs#customisation", label: "Customisation" },
      { href: "/faqs#how-to-order", label: "How to Order" },
      { href: "/shipping", label: "Shipping" },
      { href: "/returns", label: "Cancellations & Returns" },
    ],
  },
  {
    title: "Best Sellers",
    // filled from the live catalogue below
    links: [] as { href: string; label: string }[],
  },
  {
    title: "More Info",
    links: [
      { href: "/account", label: "My Account" },
      { href: "/account/orders", label: "Order History" },
      { href: "/account/credits", label: "Your Credits" },
    ],
  },
];

const socials = [
  { href: brand.social.instagram, label: "Instagram", Icon: InstagramIcon },
  { href: brand.social.facebook, label: "Facebook", Icon: FacebookIcon },
  { href: brand.social.youtube, label: "YouTube", Icon: YoutubeIcon },
  { href: brand.social.pinterest, label: "Pinterest", Icon: PinterestIcon },
];

/** the footer; its best sellers come from the live catalogue, so hidden products drop out */
export async function Footer() {
  const catalog = await getCatalog();
  const bestSellers = [...catalog].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 5);
  const cols = columns.map((c) => (c.title === "Best Sellers" ? { ...c, links: bestSellers.map((p) => ({ href: `/product/${p.slug}`, label: p.name })) } : c));
  return (
    <footer className="w-full bg-brand-50 text-ink">
      <div className="bg-brand-100">
        <div className="container-x grid-gap flex flex-col py-8 sm:py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-heading text-[22px] font-semibold text-ink sm:text-3xl">Get <span className="font-sans font-bold tracking-tight">10%</span> off your first order</p>
            <p className="mt-2 text-[15px] text-muted">Gift ideas, new arrivals and members-only offers. No spam, ever.</p>
          </div>
          <NewsletterForm />
        </div>
      </div>

      <div className="container-x grid grid-cols-2 grid-gap py-10 sm:grid-cols-3 sm:py-14 lg:grid-cols-5">
        {cols.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="mb-4 font-sans text-xs font-bold uppercase tracking-[0.16em] text-brand">{col.title}</h2>
            <ul className="space-y-3 text-sm text-muted">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="transition-colors hover:text-brand">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-line">
        <div className="container-x grid grid-gap py-10 md:grid-cols-3 md:items-center">
          <div>
            <p className="mb-3 text-sm font-semibold">Follow us</p>
            <ul className="flex gap-3">
              {socials.map(({ href, label, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${brand.name} on ${label}`}
                    className="flex size-10 items-center justify-center rounded-full bg-white text-brand shadow-soft ring-1 ring-brand-200 transition-colors hover:bg-brand hover:text-white"
                  >
                    <Icon className="size-5" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-3 text-sm text-muted">
            <a href={brand.phoneHref} className="flex items-center gap-2 hover:text-brand">
              <Phone className="size-4 text-brand" aria-hidden="true" /> {brand.phone}
            </a>
            <a href={whatsappLink(`Hi ${brand.name}, I have a question.`)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-brand">
              <WhatsAppIcon className="size-4 text-brand" /> WhatsApp us
            </a>
            <a href={`mailto:${brand.email}`} className="flex items-center gap-2 hover:text-brand">
              <Mail className="size-4 text-brand" aria-hidden="true" /> {brand.email}
            </a>
          </div>
          <div>
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Lock className="size-4 text-brand" aria-hidden="true" /> 100% Secure Payments
            </p>
            <PaymentChips />
          </div>
        </div>
      </div>

      <div className="border-t border-line">
        <p className="container-x py-5 text-center text-xs text-muted">
          © {brand.copyrightYear} {brand.name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
