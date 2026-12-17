import Link from "next/link";

import { FOOTER_LINK_GROUPS } from "@/constants/navigation";

export function FooterLinks() {
  return (
    <div className="grid grid-cols-2 gap-8 sm:gap-12">
      {FOOTER_LINK_GROUPS.map((group) => (
        <div key={group.title} className="space-y-3.5">
          <h3 className="text-sm font-semibold tracking-wide text-neutral-900">
            {group.title}
          </h3>
          <ul className="space-y-2.5">
            {group.links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-block text-sm text-neutral-600 transition-colors duration-200 hover:text-primary"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
