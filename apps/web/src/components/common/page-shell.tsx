import type { ReactNode } from "react";
import Navbar from "@components/layout/navbar";
import Footer from "@components/layout/footer";

export default function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="page-shell">
      <Navbar />
      <main tabIndex={-1} className="w-full flex-1 outline-none py-4">
        {children}
      </main>
      <Footer />
    </div>
  );
}
