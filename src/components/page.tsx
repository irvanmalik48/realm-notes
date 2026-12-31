import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { ViewTransition } from "react";
import { cn } from "@/lib/utils";

/**
 * The frame of every signed-in page. Each page renders its own, so every route change
 * swaps one <ViewTransition> for another and animates; in a layout or a shared template
 * it would stay mounted between nested routes, which then would not transition. It must
 * stay the outermost element, because React skips transitions below a new DOM node.
 */
export function Page({
  title,
  description,
  back,
  compact,
  children,
}: {
  /** Left out by pages that bring their own heading. */
  title?: React.ReactNode;
  description?: React.ReactNode;
  back?: { href: string; label: string };
  compact?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <ViewTransition
      enter={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "fade-in",
      }}
      exit={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "fade-out",
      }}
      default="none"
    >
      <main
        className={cn(
          "mx-auto w-full max-w-7xl flex-1 px-5 lg:px-8",
          compact ? "pt-6 pb-10" : "pt-8 pb-20 sm:pt-12",
        )}
      >
        {back ? (
          <Link
            href={back.href}
            transitionTypes={["nav-back"]}
            className="-ml-2 mb-5 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {back.label}
          </Link>
        ) : null}
        {title ? (
          <header className="mb-10 flex flex-col gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-balance break-words sm:text-4xl">
              {title}
            </h1>
            {description ? (
              <div className="max-w-[65ch] text-sm leading-relaxed text-pretty text-muted-foreground sm:text-base">
                {description}
              </div>
            ) : null}
          </header>
        ) : null}
        {children}
      </main>
    </ViewTransition>
  );
}
