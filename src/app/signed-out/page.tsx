import { NotebookPen } from "lucide-react";
import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Signed out" };

const messages = {
  "sign-in-failed": {
    title: "Sign-in did not finish",
    text: "The sign-in expired or was started in another tab. Try again.",
  },
  unavailable: {
    title: "Sign-in did not finish",
    text: "Realm sign-in cannot be reached right now. Try again in a moment.",
  },
  done: {
    title: "You're signed out",
    text: "Your session has ended in every Realm app that used it.",
  },
} as const;

export default async function SignedOutPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const { title, text } =
    messages[
      error === "sign-in-failed" || error === "unavailable" ? error : "done"
    ];
  return (
    <div className="flex min-h-dvh flex-col">
      <main className="mx-auto flex flex-1 w-full max-w-sm flex-col justify-center gap-8 px-5 py-12">
        <NotebookPen className="size-8" aria-hidden />
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">
            {title}
          </h1>
          <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
            {text}
          </p>
        </div>
        <a
          href="/auth/sign-in"
          className={buttonVariants({ size: "lg", className: "w-full" })}
        >
          Sign in to your notes
        </a>
      </main>
      <SiteFooter />
    </div>
  );
}
