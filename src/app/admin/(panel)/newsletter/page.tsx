import Link from "next/link";
import { Download } from "lucide-react";
import { SectionPage } from "@/components/admin/SectionPage";

export const metadata = { title: "Newsletter" };

export default function NewsletterPage() {
  return (
    <SectionPage
      section="newsletter"
      title="Newsletter"
      subtitle="Everyone who signed up for offers in the store's footer."
      addLabel="Add subscriber"
      before={
        <Link href="/admin/newsletter-export" prefetch={false} className="btn-outline mb-4 inline-flex px-4 py-2.5">
          <Download className="size-4" aria-hidden="true" /> Download list (CSV) for Mailchimp, Brevo…
        </Link>
      }
      meta={() => (r) => ({ joined: r.created_at })}
    />
  );
}
