import { SectionPage } from "@/components/admin/SectionPage";

export const metadata = { title: "Gift cards" };

export default function GiftCardsPage() {
  return <SectionPage section="gift_cards" title="Gift cards" subtitle="Create and track gift cards: who they're for, their value and what's left on them." addLabel="Create gift card" />;
}
