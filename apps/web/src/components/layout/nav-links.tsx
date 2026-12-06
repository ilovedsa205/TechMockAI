"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { label: string; href: string };

/** Navigation list that marks the current section; `orientation` picks bar or sidebar layout. */
export function NavLinks({
  items,
  orientation,
}: {
  items: NavItem[];
  orientation: "row" | "column";
}) {
  const pathname = usePathname();

  return (
    <ul className={orientation === "row" ? "flex items-center gap-1" : "flex flex-col gap-0.5"}>
      {items.map((item) => {
        const current = pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-current={current ? "page" : undefined}
              className={`block whitespace-nowrap rounded-md px-3 py-2 text-sm transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring ${
                current ? "bg-brand-soft font-medium text-brand" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
