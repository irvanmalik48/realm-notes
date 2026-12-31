"use client";

import { useState, useTransition } from "react";
import {
  type ActionResult,
  deleteNote,
  restoreNote,
} from "@/app/(notes)/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useTimeZone } from "@/lib/browser";
import { type NoteSummary, noteName, plainExcerpt } from "@/lib/notes";

export function TrashList({ notes }: { notes: NoteSummary[] }) {
  return (
    <ul>
      {notes.map((note) => (
        <TrashedNote key={note.id} note={note} />
      ))}
    </ul>
  );
}

function TrashedNote({ note }: { note: NoteSummary }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const day = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    timeZone: useTimeZone(),
  });

  const name = noteName(note, note.excerpt);
  const run = (action: (id: string) => Promise<ActionResult>) =>
    startTransition(async () => {
      const result = await action(note.id);
      setError(result.error);
      setConfirming(false);
    });

  return (
    <li className="flex flex-col gap-x-8 gap-y-3 border-t py-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="truncate font-medium">{name}</span>
        {note.title && note.excerpt ? (
          <span className="line-clamp-1 text-sm break-all text-muted-foreground">
            {plainExcerpt(note.excerpt)}
          </span>
        ) : null}
        {note.deleted_at ? (
          <span className="text-sm text-muted-foreground">
            Deleted on {day.format(new Date(note.deleted_at))}
          </span>
        ) : null}
        {error ? (
          <span role="alert" className="text-sm text-destructive">
            {error}
          </span>
        ) : null}
      </div>
      <div className="flex shrink-0 gap-2">
        <Button
          variant="outline"
          size="sm"
          aria-label={`Restore ${name}`}
          disabled={pending}
          onClick={() => run(restoreNote)}
        >
          Restore
        </Button>
        <AlertDialog open={confirming} onOpenChange={setConfirming}>
          <AlertDialogTrigger
            render={
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Delete ${name} forever`}
                disabled={pending}
              />
            }
          >
            Delete forever
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this note forever?</AlertDialogTitle>
              <AlertDialogDescription className="break-words">
                “{name}” will be gone for good.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={pending}
                onClick={() => run(deleteNote)}
              >
                Delete forever
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </li>
  );
}
