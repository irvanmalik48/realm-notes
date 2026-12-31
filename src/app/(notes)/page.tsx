import { Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { NewNote } from "@/components/new-note";
import { NoteList } from "@/components/note-list";
import { Page } from "@/components/page";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toSignIn } from "@/lib/current-session";
import { listHref } from "@/lib/note-list";
import type { NotesPage } from "@/lib/notes";
import { userApi } from "@/lib/user-api";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 50;

const first = (value?: string | string[]) =>
  (Array.isArray(value) ? value[0] : value)?.trim() ?? "";

const linkButton = buttonVariants({ variant: "outline", size: "sm" });

export default async function NotesListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = first(params.q);
  const tag = first(params.tag);
  const page = Math.min(
    Math.max(1, Number.parseInt(first(params.page), 10) || 1),
    1000,
  );

  const query = new URLSearchParams({
    q,
    tag,
    limit: String(PAGE_SIZE),
    offset: String((page - 1) * PAGE_SIZE),
  });
  const [list, tags] = await Promise.all([
    userApi<NotesPage>(`/v1/notes?${query}`),
    userApi<{ tags: { name: string; count: number }[] }>("/v1/notes/tags"),
  ]);
  if (!list.ok && list.status === 401) toSignIn(listHref({ q, tag, page }));

  const filtered = q !== "" || tag !== "";
  const pages = list.ok ? Math.ceil(list.data.total / PAGE_SIZE) : 0;

  return (
    <Page title="Notes">
      <div className="mb-8 flex flex-col gap-4">
        <div className="flex flex-wrap items-start gap-2">
          <Form
            action="/"
            role="search"
            className="flex min-w-0 flex-1 gap-2 sm:max-w-md"
          >
            {tag ? <input type="hidden" name="tag" value={tag} /> : null}
            <Input
              // A new address brings a new value with it
              key={q}
              type="search"
              name="q"
              defaultValue={q}
              placeholder={tag ? `Search in #${tag}` : "Search your notes"}
              aria-label="Search your notes"
              maxLength={200}
            />
            <Button
              type="submit"
              variant="outline"
              size="icon"
              aria-label="Search"
            >
              <Search aria-hidden />
            </Button>
          </Form>
          <NewNote tag={tag} />
        </div>
        {tags.ok && tags.data.tags.length > 0 ? (
          <nav aria-label="Tags" className="flex flex-wrap gap-1.5">
            {tags.data.tags.map(({ name, count }) => {
              const active = name === tag;
              return (
                <Link
                  key={name}
                  href={listHref({ q, tag: active ? "" : name })}
                  aria-current={active ? "true" : undefined}
                  aria-label={
                    active ? `Stop filtering by ${name}` : `${name}, ${count}`
                  }
                  className={cn(
                    buttonVariants({
                      variant: active ? "default" : "secondary",
                      size: "xs",
                    }),
                    "max-w-full",
                  )}
                >
                  <span className="truncate">#{name}</span>
                  <span className="opacity-60 tabular-nums">{count}</span>
                </Link>
              );
            })}
          </nav>
        ) : null}
      </div>

      {!list.ok ? (
        <p role="alert" className="text-sm text-destructive">
          {list.error}
        </p>
      ) : list.data.notes.length > 0 ? (
        <NoteList notes={list.data.notes} />
      ) : (
        <div className="flex flex-col items-start gap-4 border-t py-10">
          <p className="max-w-[60ch] leading-relaxed text-pretty text-muted-foreground">
            {filtered
              ? "No note matches."
              : page > 1
                ? "There are no notes on this page."
                : "Nothing here yet. Start a note to write text, formulas and pictures that only you can see."}
          </p>
          {filtered || page > 1 ? (
            <Link href="/" className={linkButton}>
              Show all notes
            </Link>
          ) : null}
        </div>
      )}

      {pages > 1 ? (
        <nav
          aria-label="Pages"
          className="flex items-center justify-between gap-4 border-t pt-6"
        >
          <span className="text-sm text-muted-foreground tabular-nums">
            Page {page} of {pages}
          </span>
          <span className="flex gap-2">
            {page > 1 ? (
              <Link
                href={listHref({ q, tag, page: page - 1 })}
                transitionTypes={["nav-back"]}
                className={linkButton}
              >
                Newer
              </Link>
            ) : null}
            {page < pages ? (
              <Link
                href={listHref({ q, tag, page: page + 1 })}
                transitionTypes={["nav-forward"]}
                className={linkButton}
              >
                Older
              </Link>
            ) : null}
          </span>
        </nav>
      ) : null}
    </Page>
  );
}
