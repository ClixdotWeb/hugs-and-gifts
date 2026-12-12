import type { MockupKind, Product, ProductFaq, Review } from "./types";

/* Sample reviews — deterministic per product so pages are stable. Replace with real reviews from your backend. */
const reviewPool: Omit<Review, "date">[] = [
  { author: "Ananya R.", rating: 5, title: "Better than I expected", body: "The colours came out exactly like on my phone. Packed really well, not a scratch on it." },
  { author: "Rohit K.", rating: 5, title: "Perfect anniversary gift", body: "My wife teared up. The preview in the editor matched what arrived — no surprises." },
  { author: "Meera S.", rating: 4, title: "Lovely, slightly late", body: "Beautiful print quality. Delivery took a day longer than estimated, but support kept me updated." },
  { author: "Farhan A.", rating: 5, title: "Ordered three more", body: "Got one for my parents and immediately ordered for my in-laws and sister. Great value." },
  { author: "Divya P.", rating: 5, title: "So easy on mobile", body: "Uploaded straight from my gallery and placed the photo with two fingers. Took two minutes." },
  { author: "Karthik V.", rating: 4, title: "Solid quality", body: "Feels premium. I zoomed in a little too much on my photo — the low-resolution warning was right!" },
  { author: "Sneha J.", rating: 5, title: "Gift wrapped beautifully", body: "Sent it straight to my friend's address and she loved the packaging as much as the gift." },
  { author: "Aditya M.", rating: 3, title: "Good, colours a bit warm", body: "Overall nice, though the print is a touch warmer than my screen. Still happy to keep it." },
];

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

export function reviewsFor(p: Product): Review[] {
  // products added in the dashboard start with no reviews (none are made up for them)
  if (!p.reviewCount) return [];
  const h = hash(p.slug);
  return Array.from({ length: 5 }, (_, i) => {
    const r = reviewPool[(h + i * 3) % reviewPool.length];
    const day = 1 + ((h >>> i) % 27); // unsigned shift: a signed one went negative and made "Invalid Date"
    const month = 1 + ((h + i) % 10);
    return { ...r, date: `2026-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}` };
  }).sort((a, b) => b.date.localeCompare(a.date));
}

export function ratingBreakdown(p: Product) {
  // spread reviewCount across 5..1 stars in proportions consistent with the average
  const weights = [5, 4, 3, 2, 1].map((s) => Math.max(0.01, 1 - Math.abs(s - p.rating) / 2.2) ** 3);
  const total = weights.reduce((a, b) => a + b, 0);
  return [5, 4, 3, 2, 1].map((s, i) => ({ stars: s, count: Math.round((weights[i] / total) * p.reviewCount) }));
}

const commonFaqs: ProductFaq[] = [
  {
    q: "What kind of photo works best?",
    a: "Use the original photo from your phone or camera rather than a screenshot or a copy forwarded on a messaging app — those are compressed. Our editor shows a print-quality check as you zoom.",
  },
  {
    q: "Can I see my design before ordering?",
    a: "Yes. Switch to “Preview” in the editor to see your design on the product. What you see there is what we print.",
  },
  {
    q: "What if it arrives damaged or isn't right?",
    a: "Tell us within 30 days with a photo and we'll reprint it or refund you — your choice. You can start a return from My Orders.",
  },
];

const kindFaqs: Partial<Record<MockupKind, ProductFaq[]>> = {
  frame: [{ q: "Does it come ready to hang?", a: "Yes — a hook is fixed on the back. Table-top sizes also include a fold-out stand." }],
  canvas: [{ q: "Will the edges show my photo?", a: "Our gallery wrap continues your photo around the sides, so keep important details away from the edges." }],
  mug: [{ q: "Is it dishwasher safe?", a: "Our classic mugs are dishwasher and microwave safe. Colour-reveal mugs should be hand-washed." }],
  phone: [{ q: "Do you make cases for my phone?", a: "Pick your model from the size list. If it isn't there, message us on WhatsApp and we'll check." }],
  tshirt: [{ q: "How do I wash it?", a: "Wash inside-out in cold water and avoid ironing directly on the print." }],
  album: [{ q: "Can I add more pages?", a: "Yes — message us after ordering and we'll add pages in multiples of four." }],
};

export function faqsFor(p: Product) {
  return [...(kindFaqs[p.personalisation.mockup] ?? []), ...commonFaqs];
}
