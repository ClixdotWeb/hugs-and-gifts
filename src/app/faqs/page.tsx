import type { Metadata } from "next";
import Link from "next/link";
import { Accordion } from "@/components/ui/Accordion";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { brand } from "@/config/brand";

export const metadata: Metadata = {
  title: "FAQs",
  description: "Answers about personalising, ordering, shipping, payments, cancellations and returns.",
  alternates: { canonical: "/faqs" },
};

const sections: { id: string; title: string; items: { q: string; a: React.ReactNode }[] }[] = [
  {
    id: "customisation",
    title: "Customisation",
    items: [
      { q: "How do I personalise a product?", a: "Open any product, pick a size and shape, then tap “Personalise”. Upload photos, drag and zoom to position them, add text if you like, and check the Preview tab before saving." },
      { q: "What photo resolution do I need?", a: "As a rule of thumb, 150 pixels per inch of print looks sharp. The editor calculates this for you and warns you if a photo is likely to print blurry." },
      { q: "Can I edit my design after adding it to the cart?", a: "Yes. In your cart, tap “Edit design” on any item. Once an order is placed it goes to print quickly, so contact us straight away if you need a change." },
      { q: "Will you check my design?", a: "Our team checks every order for obvious problems like cut-off faces or very low resolution, and will contact you before printing if something looks off." },
    ],
  },
  {
    id: "how-to-order",
    title: "How to order",
    items: [
      { q: "Do I need an account?", a: "No — you can check out as a guest. With an account you can save addresses, track orders easily and earn credits." },
      { q: "Can I order in bulk?", a: <>Yes. Quantity discounts apply automatically at 5 and 10 units, and for larger orders you can <Link href="/contact">request a quote</Link> or message us on WhatsApp.</> },
      { q: "Which payment methods do you accept?", a: "UPI, debit and credit cards, net banking and popular wallets via our secure payment partner, plus cash on delivery for most PIN codes." },
    ],
  },
  {
    id: "shipping",
    title: "Shipping",
    items: [
      { q: "How long does delivery take?", a: <>Most items are printed in 1–3 working days and delivered 2–6 days after that, depending on your PIN code. See the exact estimate on each product page or our <Link href="/shipping">shipping policy</Link>.</> },
      { q: "Is delivery free?", a: `Standard delivery is free on orders above ₹${brand.freeShippingThreshold}. Below that, a flat ₹${brand.shippingFee} applies. Express delivery costs ₹${brand.expressFee} extra.` },
      { q: "Can I send a gift directly to someone?", a: "Of course — just enter their address at checkout. We never put prices inside the parcel." },
    ],
  },
  {
    id: "returns",
    title: "Cancellations & returns",
    items: [
      { q: "Can I cancel my order?", a: "You can cancel from My Orders until your order enters printing — usually within a couple of hours of placing it." },
      { q: "What if my order arrives damaged or wrong?", a: <>Report it within 30 days from <Link href="/account/returns">Return Order</Link> with a photo, and choose a free reprint, a refund or store credit.</> },
      { q: "When will I get my refund?", a: "Refunds to cards, UPI and net banking reach you in 5–7 working days after approval. Store credit is instant." },
    ],
  },
];

export default function FaqsPage() {
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: sections.flatMap((s) =>
      s.items.filter((i) => typeof i.a === "string").map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
    ),
  };
  return (
    <div className="container-x max-w-3xl pb-12">
      <Breadcrumbs items={[{ name: "FAQs" }]} />
      <h1 className="text-2xl sm:text-[32px] lg:text-4xl">Frequently asked questions</h1>
      <nav aria-label="FAQ sections" className="my-6 flex flex-wrap gap-2">
        {sections.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="rounded-full border border-line px-3 py-1.5 text-sm font-medium hover:border-brand hover:text-brand">
            {s.title}
          </a>
        ))}
      </nav>
      <div className="space-y-10">
        {sections.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-40">
            <h2 id={`${s.id}-h`} className="mb-3 text-xl font-bold">
              {s.title}
            </h2>
            <Accordion items={s.items} />
          </section>
        ))}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </div>
  );
}
