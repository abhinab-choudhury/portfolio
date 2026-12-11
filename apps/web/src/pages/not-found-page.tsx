import { Link } from "react-router-dom";
import { useSeo } from "@lib/seo";
import PageShell from "@components/common/page-shell";

export function NotFoundPage() {
  useSeo({ title: "Page not found · Abhinab Choudhury", noindex: true });
  return (
    <PageShell>
      <h1 className="text-2xl font-bold">Page not found</h1>
      <Link className="text-link mt-4" to="/">
        Return home
      </Link>
    </PageShell>
  );
}
