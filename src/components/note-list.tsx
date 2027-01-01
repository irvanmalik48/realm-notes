"use client";

import Link from "next/link";
import { ViewTransition } from "react";
import { useTimeZone } from "@/lib/browser";
import { groupNotes } from "@/lib/note-list";
import { type NoteSummary, noteName, plainExcerpt } from "@/lib/notes";

/** Notes with the group they belong to on the left, like the sections of the account page. */
export function NoteList({ notes }: { notes: NoteSummary[] }) {
  const timeZone = useTimeZone();
  const day = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone,
  });

  return groupNotes(notes, timeZone).map(({ label, notes: group }) => (
    <section
      key={label}
      className="grid gap-x-12 gap-y-2 border-t py-6 lg:grid-cols-[15rem_minmax(0,1fr)]"
    >
      <h2 className="font-semibold tracking-tight lg:py-3">{label}</h2>
      <ul className="-mx-3 min-w-0">
        {group.map((note) => {
          const name = noteName(note, note.excerpt);
          const excerpt = plainExcerpt(note.excerpt);
          return (
            <li key={note.id}>
              <Link
                href={`/notes/${note.id}`}
                transitionTypes={["nav-forward"]}
                className="flex flex-col gap-1 rounded-md px-3 py-3 outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="flex items-baseline justify-between gap-4">
                  <ViewTransition
                    name={`note-${note.id}`}
                    share="title-morph"
                    default="none"
                  >
                    <span className="truncate font-medium">{name}</span>
                  </ViewTransition>
                  <time
                    dateTime={note.updated_at}
                    className="shrink-0 text-sm text-muted-foreground tabular-nums"
                  >
                    {day.format(new Date(note.updated_at))}
                  </time>
                </span>
                {note.title && excerpt ? (
                  <span className="line-clamp-2 max-w-[80ch] text-sm wrap-anywhere leading-relaxed text-muted-foreground">
                    {excerpt}
                  </span>
                ) : null}
                {note.tags.length > 0 ? (
                  <span className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
                    {note.tags.map((tag) => (
                      <span key={tag}>#{tag}</span>
                    ))}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  ));
}
