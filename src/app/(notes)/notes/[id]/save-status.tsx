"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { SaveStatus } from "@/lib/autosave";

const words = {
  saved: "Saved",
  unsaved: "Not saved yet",
  saving: "Saving…",
  failed: "Not saved",
  "signed-out": "Not saved",
  conflict: "Not saved",
} as const;

export function SaveState({ status }: { status: SaveStatus }) {
  return (
    <span className="text-sm text-muted-foreground" data-state={status.state}>
      {words[status.state]}
    </span>
  );
}

/** What keeps the note from being saved, and the way out of it. */
export function SaveProblem({
  status,
  onRetry,
  onOverwrite,
  onLoadNewest,
}: {
  status: SaveStatus;
  onRetry: () => void;
  onOverwrite: () => Promise<void>;
  onLoadNewest: () => Promise<boolean>;
}) {
  const [busy, setBusy] = useState(false);
  const run = (action: () => Promise<unknown>) => {
    setBusy(true);
    void action().finally(() => setBusy(false));
  };

  if (status.state === "conflict")
    return (
      <Notice text="This note was changed somewhere else. Keeping your version replaces the other one.">
        <Button size="sm" disabled={busy} onClick={() => run(onOverwrite)}>
          Keep mine
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => run(onLoadNewest)}
        >
          Load the other version
        </Button>
      </Notice>
    );
  if (status.state === "signed-out")
    return (
      <Notice text="You are signed out. Sign in in a new tab and come back; your text stays here and is saved then.">
        <Button
          size="sm"
          nativeButton={false}
          render={<a href="/auth/sign-in" target="_blank" rel="noopener" />}
        >
          Sign in
        </Button>
      </Notice>
    );
  if (status.state === "failed")
    return (
      <Notice
        text={`${status.error}${status.retrying ? " Saving is tried again on its own." : ""}`}
      >
        <Button size="sm" variant="outline" onClick={onRetry}>
          Try now
        </Button>
      </Notice>
    );
  return null;
}

function Notice({
  text,
  children,
}: {
  text: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm"
    >
      <p className="min-w-0 flex-1 basis-64 text-pretty">{text}</p>
      <div className="flex gap-2">{children}</div>
    </div>
  );
}
