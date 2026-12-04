import Link from "next/link";
import { SearchBox } from "@/components/layout/SearchBox";

export default function NotFound() {
  return (
    <div className="container-x flex flex-col items-center py-20 text-center">
      <p className="font-heading text-7xl font-semibold text-brand">404</p>
      <h1 className="mt-2 text-2xl font-bold">We couldn&apos;t find that page</h1>
      <p className="mt-2 text-muted">It may have moved, or the link might be mistyped. Try a search instead:</p>
      <SearchBox className="mt-6 w-full max-w-md" />
      <Link href="/" className="btn-primary mt-6">
        Back to the homepage
      </Link>
    </div>
  );
}
