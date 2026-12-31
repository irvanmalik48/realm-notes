"use client";

import { useState } from "react";
import type { Note } from "@/lib/notes";
import { Editor } from "./editor";
import { fetchNote } from "./note-requests";

/** Holds the version being edited, so that a newer one can take the editor's place. */
export function NoteView({
  loaded,
  knownTags,
}: {
  loaded: Note;
  knownTags: string[];
}) {
  const [note, setNote] = useState(loaded);
  return (
    <Editor
      key={note.version}
      note={note}
      knownTags={knownTags}
      onLoadNewest={async () => {
        const newest = await fetchNote(note.id);
        if (newest) setNote(newest);
        return newest !== null;
      }}
    />
  );
}
