import { Suspense, type ReactNode } from "react";

import { Navbar } from "@/components/shared/navbar";
import { CartProvider } from "@/providers/CartProvider";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <Suspense
        fallback={
          <header className="h-16 w-full border-b border-neutral-200/80 bg-white" />
        }
      >
        <Navbar />
      </Suspense>
      {children}
    </CartProvider>
  );
}
