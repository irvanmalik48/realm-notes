"use client";

import type { EditorView } from "@codemirror/view";
import { Pin, PinOff, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useRef,
  useState,
  useTransition,
  ViewTransition,
} from "react";
import { pinNote, trashNote } from "@/app/(notes)/actions";
import { Markdown } from "@/components/markdown";
import { TipButton } from "@/components/tip-button";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { createAutosave, type SaveStatus } from "@/lib/autosave";
import { useIsWide } from "@/lib/browser";
import { insertBlock, toggleTask } from "@/lib/markdown-edit";
import { type Draft, MAX_TITLE, type Note } from "@/lib/notes";
import { uploadImage } from "@/lib/prepare-image";
import { cn } from "@/lib/utils";
import { discardEmpty, fetchNote, saveNote } from "./note-requests";
import { SaveProblem, SaveState } from "./save-status";
import { TagInput } from "./tag-input";
import { runCommand, TextField } from "./text-field";
import { type Command, Toolbar } from "./toolbar";

type Mode = "write" | "both" | "read";

const modes: { mode: Mode; label: string }[] = [
  { mode: "write", label: "Write" },
  { mode: "both", label: "Both" },
  { mode: "read", label: "Read" },
];

const isEmpty = ({ title, content, tags }: Draft) =>
  !title && !content && tags.length === 0;

const altText = (file: File) =>
  file.name
    .replace(/\.\w+$/, "")
    .replace(/[[\]\\\n]/g, "")
    .trim() || "Picture";

export function Editor({
  note,
  knownTags,
  onLoadNewest,
}: {
  note: Note;
  /** The tags of all notes, to pick from. */
  knownTags: string[];
  /** Replaces this editor with one for the newest version; false if that failed. */
  onLoadNewest: () => Promise<boolean>;
}) {
  const router = useRouter();
  const wide = useIsWide();
  const isNew = note.version === 1 && isEmpty(note);
  const [chosen, setChosen] = useState<Mode>("both");
  const narrowMode = isNew ? "write" : "read";
  const mode = !wide && chosen === "both" ? narrowMode : chosen;

  const [draft, setDraft] = useState<Draft>({
    title: note.title,
    // The editor ends lines this way, whatever another program stored
    content: note.content.replace(/\r\n?/g, "\n"),
    tags: note.tags,
  });
  const preview = useDeferredValue(draft.content);
  const [status, setStatus] = useState<SaveStatus>({ state: "saved" });
  const [autosave] = useState(() =>
    createAutosave({
      stored: { id: note.id, version: note.version },
      initial: draft,
      save: saveNote,
      load: fetchNote,
      onStatus: setStatus,
    }),
  );
  const [pinned, setPinned] = useState(note.is_pinned);
  const [error, setError] = useState<string>();
  const [uploading, setUploading] = useState(0);
  const [pending, startTransition] = useTransition();

  const titleField = useRef<HTMLTextAreaElement>(null);
  const view = useRef<EditorView>(null);
  const reader = useRef<HTMLDivElement>(null);
  /** The text as it is now, also for uploads that end after the page was left. */
  const latest = useRef(draft);
  const uploads = useRef(0);
  const trashed = useRef(false);
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);

  const change = (part: Partial<Draft>) => {
    const next = { ...latest.current, ...part };
    latest.current = next;
    setDraft(next);
    autosave.change(next);
  };

  useEffect(() => {
    if (isNew) titleField.current?.focus();
  }, [isNew]);

  useEffect(() => {
    clearTimeout(leaving.current);
    const warn = (event: BeforeUnloadEvent) => {
      if (autosave.isDirty() || uploads.current > 0) event.preventDefault();
    };
    const save = () => void autosave.flush();
    window.addEventListener("beforeunload", warn);
    window.addEventListener("focus", save);
    document.addEventListener("visibilitychange", save);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("focus", save);
      document.removeEventListener("visibilitychange", save);
      // Waits a moment, because React may mount the same editor again right away
      leaving.current = setTimeout(async () => {
        if (trashed.current) return;
        if (isNew && !uploads.current && isEmpty(latest.current)) {
          await discardEmpty(note.id);
        } else await autosave.flush();
        autosave.dispose();
        // Lists and notes the browser kept would still show the old text
        router.refresh();
      });
    };
  }, [autosave, isNew, note.id, router]);

  const run = (command: Command) => {
    if (view.current) runCommand(view.current, command);
  };

  /** Swaps a placeholder for the picture without moving the cursor. */
  const replaceText = (search: string, replacement: string) => {
    const { content } = latest.current;
    const at = content.indexOf(search);
    if (at === -1) return;
    if (view.current) {
      const { state } = view.current;
      const changes = state.changes({
        from: at,
        to: at + search.length,
        insert: replacement,
      });
      // A cursor right behind the placeholder stays behind the picture
      view.current.dispatch({
        changes,
        selection: state.selection.map(changes, 1),
      });
      return;
    }
    change({
      content:
        content.slice(0, at) + replacement + content.slice(at + search.length),
    });
    void autosave.flush().then(() => router.refresh());
  };

  const flipTask = useCallback((offset: number) => {
    const target = view.current;
    const edit = target && toggleTask(target.state.doc.toString(), offset);
    if (!edit) return;
    target.dispatch({
      changes: { from: edit.from, to: edit.to, insert: edit.insert },
      userEvent: "input",
    });
  }, []);

  const addImages = async (files: File[]) => {
    if (files.length === 0) return;
    if (mode === "read") setChosen("write");
    setError(undefined);
    const waiting = files.map((file) => {
      uploads.current += 1;
      const alt = altText(file);
      return {
        file,
        alt,
        placeholder: `![Uploading ${alt} (${uploads.current})…]()`,
      };
    });
    setUploading(uploads.current);
    const block = waiting.map(({ placeholder }) => placeholder).join("\n\n");
    run((text, start, end) =>
      insertBlock(text, start, end, block, [
        block.length + 1,
        block.length + 1,
      ]),
    );
    // One after another, which is gentler on phones than decoding them all at once
    for (const { file, alt, placeholder } of waiting) {
      try {
        replaceText(placeholder, `![${alt}](${await uploadImage(file)})`);
      } catch (reason) {
        replaceText(placeholder, "");
        setError(
          reason instanceof Error
            ? `${alt}: ${reason.message}`
            : "The picture could not be added.",
        );
      }
      uploads.current -= 1;
      setUploading(uploads.current);
    }
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey)
      return;
    if (event.key.toLowerCase() !== "s") return;
    event.preventDefault();
    void autosave.flush();
  };

  const togglePin = () =>
    startTransition(async () => {
      const result = await pinNote(note.id, !pinned);
      setError(result.error);
      if (!result.error) setPinned(!pinned);
    });

  const moveToTrash = () =>
    startTransition(async () => {
      await autosave.flush();
      if (autosave.isDirty()) {
        setError("Save the note before moving it to the trash.");
        return;
      }
      const result = await trashNote(note.id);
      setError(result.error);
      if (result.error) return;
      trashed.current = true;
      autosave.dispose();
      router.push("/", { transitionTypes: ["nav-back"] });
      router.refresh();
    });

  const both = mode === "both";
  const pane = both ? "min-h-0" : "min-h-[60dvh]";

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the shortcut works in every field inside
    <div
      className={cn(
        "flex flex-col gap-3",
        // The rest of the screen, so that only the two columns scroll
        both && "h-[calc(100dvh-9.625rem)] min-h-[30rem]",
      )}
      onKeyDown={onKeyDown}
    >
      <div className="flex items-start gap-3">
        <ViewTransition
          name={`note-${note.id}`}
          share="title-morph"
          default="none"
        >
          <h1 className="min-w-0 flex-1">
            <Textarea
              ref={titleField}
              rows={1}
              value={draft.title}
              onChange={(event) =>
                change({ title: event.target.value.replace(/\s*\n\s*/g, " ") })
              }
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.nativeEvent.isComposing)
                  return;
                event.preventDefault();
                view.current?.focus();
              }}
              placeholder="Title"
              aria-label="Title"
              maxLength={MAX_TITLE}
              enterKeyHint="next"
              className="min-h-0 resize-none rounded-sm border-0 bg-transparent p-0 text-2xl leading-tight font-semibold tracking-tight shadow-none placeholder:text-muted-foreground/60 focus-visible:ring-0 sm:text-3xl md:text-3xl dark:bg-transparent"
            />
          </h1>
        </ViewTransition>
        <div className="flex shrink-0 gap-1">
          <TipButton
            label={pinned ? "Unpin" : "Pin to the top"}
            size="icon"
            disabled={pending}
            onClick={togglePin}
          >
            {pinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
          </TipButton>
          <TipButton
            label="Move to the trash"
            size="icon"
            disabled={pending || uploading > 0}
            onClick={moveToTrash}
          >
            <Trash2 aria-hidden />
          </TipButton>
        </div>
      </div>

      <TagInput
        tags={draft.tags}
        known={knownTags}
        onChange={(tags) => change({ tags })}
      />

      <div className="sticky top-14 z-30 -mx-5 flex shrink-0 flex-col gap-2 border-y bg-background/90 px-5 py-1.5 backdrop-blur-md pointer-coarse:bg-background lg:mx-0 lg:px-0">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <fieldset aria-label="View" className="flex">
            {modes.map((option) =>
              option.mode === "both" && !wide ? null : (
                <Button
                  key={option.mode}
                  variant={mode === option.mode ? "secondary" : "ghost"}
                  size="sm"
                  aria-pressed={mode === option.mode}
                  onClick={() => setChosen(option.mode)}
                >
                  {option.label}
                </Button>
              ),
            )}
          </fieldset>
          {mode === "read" ? null : (
            <Toolbar
              onCommand={run}
              onImages={(files) => void addImages(files)}
            />
          )}
          <div role="status" className="ml-auto">
            {uploading > 0 ? (
              <span className="text-sm text-muted-foreground">
                Adding {uploading === 1 ? "a picture" : `${uploading} pictures`}
                …
              </span>
            ) : (
              <SaveState status={status} />
            )}
          </div>
        </div>
        <SaveProblem
          status={status}
          onRetry={() => void autosave.flush()}
          onOverwrite={autosave.overwrite}
          onLoadNewest={onLoadNewest}
        />
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>

      <div
        className={cn(
          "grid min-h-0",
          both && "flex-1 grid-cols-2 grid-rows-[minmax(0,1fr)] divide-x",
        )}
      >
        <TextField
          initial={draft.content}
          onChange={(content) => change({ content })}
          onImages={(files) => void addImages(files)}
          onView={(next) => {
            view.current = next;
          }}
          hidden={mode === "read"}
          onScrollCapture={() => {
            const from = view.current?.scrollDOM;
            const to = reader.current;
            if (!from || !to || !both) return;
            const range = from.scrollHeight - from.clientHeight;
            if (range > 0)
              to.scrollTop =
                (from.scrollTop / range) * (to.scrollHeight - to.clientHeight);
          }}
          className={cn(pane, both ? "pr-6" : "max-w-[90ch]")}
        />
        {mode === "write" ? null : (
          <div
            ref={reader}
            tabIndex={both ? 0 : undefined}
            className={cn(
              "min-w-0 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              pane,
              both ? "overflow-y-auto pl-6" : "max-w-[75ch]",
            )}
          >
            {preview.trim() ? (
              <Markdown text={preview} onToggleTask={flipTask} />
            ) : (
              <p className="text-muted-foreground">
                {both
                  ? "Your note appears here as you write."
                  : "This note is empty."}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
