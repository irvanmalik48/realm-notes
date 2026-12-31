import Link from "next/link";
import { Page } from "@/components/page";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <Page
      title="There is no such note"
      description="It may be in the trash, deleted, or in another account."
    >
      <div className="flex flex-wrap gap-2">
        <Link
          href="/"
          transitionTypes={["nav-back"]}
          className={buttonVariants({ variant: "outline" })}
        >
          Go to your notes
        </Link>
        <Link href="/trash" className={buttonVariants({ variant: "ghost" })}>
          Look in the trash
        </Link>
      </div>
    </Page>
  );
}
