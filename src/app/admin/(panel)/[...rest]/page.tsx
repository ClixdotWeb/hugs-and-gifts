import { redirect } from "next/navigation";

// this page only redirects, so there's no UI to check for instant navigation
export const instant = false;

/** any dashboard address that doesn't exist (e.g. an old or mistyped link) goes to the dashboard home */
export default function UnknownAdminPage() {
  redirect("/admin");
}
