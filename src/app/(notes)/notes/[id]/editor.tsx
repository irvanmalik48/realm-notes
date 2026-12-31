"use client";

import { Pin, PinOff, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useDeferredValue,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { pinNote, trashNote } from "@/app/(notes)/actions";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { createAutosave, type SaveStatus } from "@/lib/autosave";
import { useIsWide } from "@/lib/browser";
import { type Edit, insertBlock } from "@/lib/markdown-edit";
import { type Draft, MAX_TITLE, type Note } from "@/lib/notes";
import { uploadImage } from "@/lib/prepare-image";
import { cn } from "@/lib/utils";
import { discardEmpty, fetchNote, saveNote } from "./note-requests";
import { SaveProblem, SaveState } from "./save-status";
import { TagInput } from "./tag-input";
import { type Command, commands, Toolbar } from "./toolbar";

type Mode = "write" | "both" | "read";

const modes: { mode: Mode; label: string }[] = [
  { mode: "write", label: "Write" },
  { mode: "both", label: "Both" },
  { mode: "read", label: "Read" },
];

const isEmpty = ({ title, content, tags }: Draft) =>
  !title && !content && tags.length === 0;

/** Puts an edit into the field like typing would, so that undo takes it back. */
function applyEdit(field: HTMLTextAreaElement, edit: Edit) {
  field.focus();
  field.setSelectionRange(edit.from, edit.to);
  if (!document.execCommand("insertText", false, edit.insert)) {
    field.setRangeText(edit.insert, edit.from, edit.to, "end");
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }
  field.setSelectionRange(...edit.select);
}

const altText = (file: File) =>
  file.name
    .replace(/\.\w+$/, "")
    .replace(/[[\]\\\n]/g, "")
    .trim() || "Picture";

export function Editor({
  note,
  onLoadNewest,
}: {
  note: Note;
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
    content: note.content,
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

  const titleField = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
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
    const text = field.current;
    if (!text) return;
    applyEdit(
      text,
      command(text.value, text.selectionStart, text.selectionEnd),
    );
  };

  /** Swaps a placeholder for the picture without moving the cursor. */
  const replaceText = (search: string, replacement: string) => {
    const text = field.current;
    const at = (text?.value ?? latest.current.content).indexOf(search);
    if (at === -1) return;
    if (text) {
      text.setRangeText(replacement, at, at + search.length, "preserve");
      text.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    const { content } = latest.current;
    change({
      content:
        content.slice(0, at) + replacement + content.slice(at + search.length),
    });
    void autosave.flush().then(() => router.refresh());
  };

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

  const takeImages = (event: React.SyntheticEvent, data: DataTransfer) => {
    const images = [...data.files].filter((f) => f.type.startsWith("image/"));
    // Office apps add a picture of the text they copy
    if (images.length === 0 || data.types.includes("text/plain")) return;
    event.preventDefault();
    void addImages(images);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey)
      return;
    const command = {
      b: commands.bold,
      i: commands.italic,
      k: commands.link,
      m: commands.formula,
    }[event.key.toLowerCase()];
    if (command && event.target === field.current) {
      event.preventDefault();
      run(command);
    } else if (event.key.toLowerCase() === "s") {
      event.preventDefault();
      void autosave.flush();
    }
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

  const PinIcon = pinned ? PinOff : Pin;
  const pane =
    mode === "both" ? "h-[calc(100dvh-19rem)] min-h-80" : "min-h-[60dvh]";

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: shortcuts for the fields inside
    <div className="flex flex-col gap-4" onKeyDown={onKeyDown}>
      <div className="flex items-start gap-3">
        <h1 className="min-w-0 flex-1">
          <input
            ref={titleField}
            value={draft.title}
            onChange={(event) => change({ title: event.target.value })}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing)
                return;
              event.preventDefault();
              field.current?.focus();
            }}
            placeholder="Title"
            aria-label="Title"
            maxLength={MAX_TITLE}
            className="w-full rounded-sm bg-transparent text-2xl font-semibold tracking-tight outline-none placeholder:text-muted-foreground/60 sm:text-3xl"
          />
        </h1>
        <div className="flex shrink-0 gap-1">
          <Button
            variant="ghost"
            size="icon"
            title={pinned ? "Unpin" : "Pin to the top"}
            aria-label={pinned ? "Unpin" : "Pin to the top"}
            disabled={pending}
            onClick={togglePin}
          >
            <PinIcon aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Move to the trash"
            aria-label="Move to the trash"
            disabled={pending || uploading > 0}
            onClick={moveToTrash}
          >
            <Trash2 aria-hidden />
          </Button>
        </div>
      </div>

      <TagInput tags={draft.tags} onChange={(tags) => change({ tags })} />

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

      <div className="sticky top-14 z-30 -mx-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-y bg-background/90 px-5 py-1.5 backdrop-blur-md lg:mx-0 lg:px-0">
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
              Adding {uploading === 1 ? "a picture" : `${uploading} pictures`}…
            </span>
          ) : (
            <SaveState status={status} />
          )}
        </div>
      </div>

      <div className={cn("grid", mode === "both" && "grid-cols-2 divide-x")}>
        <textarea
          ref={field}
          value={draft.content}
          onChange={(event) => change({ content: event.target.value })}
          onPaste={(event) => takeImages(event, event.clipboardData)}
          onDrop={(event) => takeImages(event, event.dataTransfer)}
          onDragOver={(event) => {
            if (event.dataTransfer.types.includes("Files"))
              event.preventDefault();
          }}
          onScroll={({ currentTarget: from }) => {
            const to = reader.current;
            const range = from.scrollHeight - from.clientHeight;
            if (to && mode === "both" && range > 0)
              to.scrollTop =
                (from.scrollTop / range) * (to.scrollHeight - to.clientHeight);
          }}
          hidden={mode === "read"}
          aria-label="Note"
          placeholder={
            "Write in Markdown. Formulas go between dollar signs, like $e^{i\\pi} = -1$, and pictures can be pasted or dropped here."
          }
          spellCheck
          className={cn(
            "w-full resize-none bg-transparent font-mono text-base leading-relaxed outline-none placeholder:text-muted-foreground/70 md:text-sm md:leading-relaxed",
            pane,
            mode === "both" ? "pr-6" : "field-sizing-content max-w-[90ch]",
          )}
        />
        {mode === "write" ? null : (
          <div
            ref={reader}
            tabIndex={mode === "both" ? 0 : undefined}
            className={cn(
              "min-w-0 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              pane,
              mode === "both" ? "overflow-y-auto pl-6" : "max-w-[75ch]",
            )}
          >
            {preview.trim() ? (
              <Markdown text={preview} />
            ) : (
              <p className="text-muted-foreground">
                {mode === "both"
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
