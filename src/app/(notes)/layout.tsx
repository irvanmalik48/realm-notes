import { LogOut, NotebookPen, UserRound } from "lucide-react";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { Button, buttonVariants } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import { env } from "@/env";

const items = [
  { href: "/", label: "Notes" },
  { href: "/trash", label: "Trash" },
];

export default function NotesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <header
        style={{ viewTransitionName: "site-header" }}
        className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md pointer-coarse:bg-background"
      >
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-x-3 px-5 sm:gap-x-6 lg:px-8">
          <Link
            href="/"
            transitionTypes={["nav-back"]}
            className="flex items-center gap-2.5 rounded-sm font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <NotebookPen className="size-5" aria-hidden />
            <span className="max-sm:sr-only">Realm Notes</span>
          </Link>
          <SiteNav items={items} />
          <div className="ml-auto flex items-center gap-1">
            <a
              href={`${env.ACCOUNTS_URL}/account`}
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              <UserRound aria-hidden />
              <span className="max-sm:sr-only">Account</span>
            </a>
            <form action="/auth/sign-out" method="post">
              <Button type="submit" variant="ghost" size="sm">
                <LogOut aria-hidden />
                <span className="max-sm:sr-only">Sign out</span>
              </Button>
            </form>
          </div>
        </div>
      </header>
      <TooltipProvider delay={400}>{children}</TooltipProvider>
      <SiteFooter />
    </div>
  );
}
