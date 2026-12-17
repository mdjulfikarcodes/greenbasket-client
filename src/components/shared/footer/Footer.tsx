import Link from "next/link";
import { ShoppingBasket } from "lucide-react";

import { Separator } from "@/components/ui/separator";
import { BRAND_CONFIG } from "@/constants/navigation";

import { FooterLinks } from "./FooterLinks";
import { FooterSocials } from "./FooterSocials";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-neutral-200/80 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-8">
          <div className="space-y-4 md:col-span-5">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-lg transition-opacity duration-200 hover:opacity-90"
            >
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                <ShoppingBasket className="size-5" />
              </span>
              <div className="flex flex-col leading-none">
                <span className="text-lg font-bold tracking-tight text-neutral-900">
                  {BRAND_CONFIG.name}
                </span>
                <span className="text-[11px] font-medium tracking-wide text-primary">
                  {BRAND_CONFIG.tagline}
                </span>
              </div>
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-neutral-600">
              {BRAND_CONFIG.description}
            </p>
          </div>

          <div className="md:col-span-4">
            <FooterLinks />
          </div>

          <div className="md:col-span-3 md:flex md:justify-end">
            <FooterSocials />
          </div>
        </div>

        <Separator className="my-8 bg-neutral-200/70" />

        <div className="flex flex-col items-center justify-between gap-3 text-center text-xs text-neutral-500 sm:flex-row sm:text-left">
          <p>
            &copy; {BRAND_CONFIG.copyrightYear} {BRAND_CONFIG.name}. All rights
            reserved.
          </p>
          <p className="text-neutral-500">
            Fresh organic groceries delivered locally.
          </p>
        </div>
      </div>
    </footer>
  );
}
