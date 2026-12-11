import { Link } from "react-router-dom";
import PageShell from "@components/common/page-shell";

export function NotFoundPage() {
  return (
    <PageShell>
      <h1 className="text-2xl font-bold">Page not found</h1>
      <Link className="text-link mt-4" to="/">
        Return home
      </Link>
    </PageShell>
  );
}
