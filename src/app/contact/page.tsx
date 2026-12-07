import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/layout/ContactForm";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { brand } from "@/config/brand";

export const metadata: Metadata = {
  title: "Contact Us",
  description: `Get help with an order, a design or a bulk quote. Call, WhatsApp or email ${brand.name}.`,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="container-x pb-12">
      <Breadcrumbs items={[{ name: "Contact Us" }]} />
      <h1 className="text-2xl sm:text-[32px] lg:text-4xl">Contact us</h1>
      <p className="mt-2 text-muted">We usually reply within a few hours, Monday to Saturday.</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <ContactForm />
        <aside className="space-y-4">
          <div className="card space-y-3 p-5 text-sm">
            <a href={brand.phoneHref} className="flex items-center gap-3 hover:text-brand">
              <Phone className="size-5 text-brand" aria-hidden="true" /> {brand.phone}
            </a>
            <a href={`mailto:${brand.email}`} className="flex items-center gap-3 hover:text-brand">
              <Mail className="size-5 text-brand" aria-hidden="true" /> {brand.email}
            </a>
            <p className="flex items-start gap-3">
              <MapPin className="size-5 shrink-0 text-brand" aria-hidden="true" /> {brand.address}
            </p>
            <p className="flex items-center gap-3">
              <Clock className="size-5 text-brand" aria-hidden="true" /> Mon–Sat, 9:30 am – 7:00 pm
            </p>
          </div>
          <WhatsAppButton message={`Hi ${brand.name}, I need some help.`} className="w-full" />
        </aside>
      </div>
    </div>
  );
}
