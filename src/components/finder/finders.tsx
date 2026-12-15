"use client";

import { fromPrice } from "@/data/products";
import type { Product } from "@/data/types";
import { Wizard, type WizardStep } from "./Wizard";

const occasionStep: WizardStep = {
  key: "occasion",
  title: "Occasion",
  question: "What's the occasion?",
  options: [
    { value: "birthday", label: "Birthday", hint: "Another lap around the sun" },
    { value: "anniversary", label: "Anniversary", hint: "Years worth framing" },
    { value: "valentines", label: "Valentine's Day", hint: "For the one you love" },
    { value: "wedding", label: "Wedding", hint: "For the happy couple" },
    { value: "mothers-day", label: "Mother's Day", hint: "A thank you for Mum" },
    { value: "fathers-day", label: "Father's Day", hint: "For the best dad around" },
    { value: "housewarming", label: "Housewarming", hint: "A first touch for a new home" },
    { value: "baby", label: "New baby", hint: "Tiny hands, big moments" },
    { value: "corporate", label: "Corporate / team", hint: "For the people you work with" },
    { value: "just-because", label: "Just because", hint: "No reason needed" },
  ],
};

const budgetStep: WizardStep = {
  key: "budget",
  title: "Budget",
  question: "What would you like to spend?",
  options: [
    { value: "500", label: "Under ₹500", hint: "Small and thoughtful" },
    { value: "1000", label: "Under ₹1,000", hint: "Our most loved range" },
    { value: "2000", label: "Under ₹2,000", hint: "Something a little special" },
    { value: "any", label: "No limit", hint: "Show me everything" },
  ],
};

const withinBudget = (p: Product, budget: string) => budget === "any" || fromPrice(p) < Number(budget);

/* Product Finder: occasion → product type → budget */
const TYPE_GROUPS: Record<string, { label: string; hint: string; categories: string[] }> = {
  wall: { label: "Wall art & frames", hint: "Canvases, frames and wall art", categories: ["wall-decoratives", "wall-photo-frames"] },
  desk: { label: "Desk & table-top", hint: "Lamps, calendars and stands", categories: ["desk-decoratives"] },
  albums: { label: "Albums & prints", hint: "Photo books and prints", categories: ["photo-albums-prints"] },
  home: { label: "Mugs, cushions & home", hint: "Mugs, cushions and more", categories: ["home-decoratives", "mugs-drinkware"] },
  wear: { label: "Wearables & bags", hint: "T-shirts, caps and totes", categories: ["fashion-accessories"] },
  tech: { label: "Phone & tech", hint: "Cases and accessories", categories: ["mobile-accessories"] },
  car: { label: "Car & keychains", hint: "Car charms and keychains", categories: ["car-accessories"] },
  kids: { label: "For kids", hint: "Bottles, labels and fun", categories: ["kids-zone"] },
  business: { label: "Business & stationery", hint: "Cards, notebooks and kits", categories: ["business-needs"] },
};

export function ProductFinder({ products }: { products: Product[] }) {
  return (
    <Wizard
      products={products}
      resultsTitle="Our picks for you"
      steps={[
        occasionStep,
        {
          key: "type",
          title: "Product type",
          question: "What kind of product are you after?",
          options: Object.entries(TYPE_GROUPS).map(([value, g]) => ({ value, label: g.label, hint: g.hint })),
        },
        budgetStep,
      ]}
      match={(p, a) => {
        if (!TYPE_GROUPS[a.type]?.categories.includes(p.category)) return 0;
        if (!withinBudget(p, a.budget)) return 0;
        return 1 + (p.occasions.includes(a.occasion as never) ? 5 : 0) + (p.popular ? 1 : 0);
      }}
    />
  );
}

/* Gift Finder quiz: occasion → recipient → budget */
export function GiftFinder({ products }: { products: Product[] }) {
  return (
    <Wizard
      products={products}
      resultsTitle="Gifts they'll love"
      steps={[
        occasionStep,
        {
          key: "recipient",
          title: "Recipient",
          question: "Who is it for?",
          options: [
            { value: "partner", label: "Partner", hint: "Someone special" },
            { value: "parents", label: "Mum or Dad", hint: "The ones who raised you" },
            { value: "friend", label: "Friend", hint: "Your favourite people" },
            { value: "kids", label: "Kids", hint: "Little ones and growing ones" },
            { value: "family", label: "The whole family", hint: "Something everyone shares" },
            { value: "colleague", label: "Colleague", hint: "Teammates and managers" },
            { value: "client", label: "Client", hint: "Thank-yous that stand out" },
            { value: "self", label: "Treat myself", hint: "You deserve it too" },
          ],
        },
        budgetStep,
      ]}
      match={(p, a) => {
        if (!withinBudget(p, a.budget)) return 0;
        const o = p.occasions.includes(a.occasion as never);
        const r = p.recipients.includes(a.recipient as never);
        if (!o && !r) return 0;
        return (o ? 3 : 0) + (r ? 4 : 0) + (p.popular ? 1 : 0);
      }}
    />
  );
}
