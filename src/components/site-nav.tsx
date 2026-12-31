"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { ViewTransition } from "react";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string };

/** Dims the label while its page loads, but only once the wait is noticeable. */
function NavLabel({ children }: { children: React.ReactNode }) {
  const { pending } = useLinkStatus();
  return (
    <span
      className={cn(
        "transition-opacity",
        pending && "opacity-50 delay-150 duration-300",
      )}
    >
      {children}
    </span>
  );
}

/** The list is the home page, and the notes opened from it belong to it. */
const isUnder = (pathname: string, href: string) =>
  href === "/"
    ? pathname === "/" || pathname.startsWith("/notes/")
    : pathname === href;

/**
 * Slides follow the order of the links; the active link leads from a detail page back up
 * to its list. The array has to be new for every pathname: a link that does not render
 * again after a navigation loses its types on the next click.
 */
function transitionTypes(pathname: string, items: NavItem[], index: number) {
  const current = items.findIndex(({ href }) => isUnder(pathname, href));
  return [index <= current ? "nav-back" : "nav-forward"];
}

export function SiteNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="flex h-14">
      {items.map(({ href, label }, index) => {
        const active = isUnder(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            transitionTypes={transitionTypes(pathname, items, index)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex shrink-0 items-center rounded-sm px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
              active
                ? "font-medium text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <NavLabel>{label}</NavLabel>
            {active ? (
              <ViewTransition name="nav-active" share="nav-bar" default="none">
                <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-primary" />
              </ViewTransition>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
