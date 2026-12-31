"use client";

import { Plus } from "lucide-react";
import { useActionState } from "react";
import { createNote } from "@/app/(notes)/actions";
import { Button } from "@/components/ui/button";

/** Starts a note and opens it. Inside a tag, the note gets that tag. */
export function NewNote({ tag }: { tag?: string }) {
  const [state, action, pending] = useActionState(
    async () => createNote(tag),
    {},
  );
  return (
    <form action={action} className="flex flex-col gap-2">
      <Button type="submit" disabled={pending} className="self-start">
        <Plus aria-hidden />
        New note
      </Button>
      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
