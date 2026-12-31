"use client";

import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorState, Prec } from "@codemirror/state";
import { EditorView, keymap, placeholder } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { useEffect, useEffectEvent, useRef } from "react";
import type { Edit } from "@/lib/markdown-edit";
import { cn } from "@/lib/utils";
import { type Command, commands } from "./toolbar";

const HINT =
  "Write in Markdown. Formulas go between dollar signs, like $e^{i\\pi} = -1$, and pictures can be pasted or dropped here.";

/** Puts an edit into the text and leaves the cursor where the edit wants it. */
function applyEdit(view: EditorView, edit: Edit) {
  const { from, to, insert, select } = edit;
  view.dispatch({
    changes: { from, to, insert },
    selection: { anchor: select[0], head: select[1] },
    scrollIntoView: true,
    userEvent: "input",
  });
  view.focus();
}

export function runCommand(view: EditorView, command: Command) {
  const { from, to } = view.state.selection.main;
  applyEdit(view, command(view.state.doc.toString(), from, to));
}

const shortcut = (key: string, command: Command) => ({
  key,
  run: (view: EditorView) => {
    runCommand(view, command);
    return true;
  },
});

const muted = "var(--muted-foreground)";

const look = [
  EditorView.theme(
    {
      "&": { height: "100%", backgroundColor: "transparent" },
      "&.cm-focused": { outline: "none" },
      ".cm-scroller": {
        fontFamily: "var(--font-mono)",
        lineHeight: "1.65",
        overflow: "auto",
      },
      ".cm-content": { padding: "0 0 4rem", caretColor: "var(--foreground)" },
      ".cm-line": { padding: "0" },
      ".cm-placeholder": { color: muted },
    },
    { dark: true },
  ),
  syntaxHighlighting(
    HighlightStyle.define([
      { tag: tags.heading, fontWeight: "600" },
      { tag: tags.strong, fontWeight: "600" },
      { tag: tags.emphasis, fontStyle: "italic" },
      { tag: tags.strikethrough, textDecoration: "line-through" },
      { tag: [tags.processingInstruction, tags.url, tags.quote], color: muted },
    ]),
  ),
];

/** The Markdown of a note. It keeps its own text; changes from outside go through its view. */
export function TextField({
  initial,
  onChange,
  onImages,
  onView,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "onChange"> & {
  initial: string;
  onChange: (text: string) => void;
  onImages: (files: File[]) => void;
  /** Hands out the editor, and null once it is gone. */
  onView: (view: EditorView | null) => void;
}) {
  const parent = useRef<HTMLDivElement>(null);

  const takeImages = useEffectEvent((data: DataTransfer | null) => {
    const images = [...(data?.files ?? [])].filter((file) =>
      file.type.startsWith("image/"),
    );
    // Office apps add a picture of the text they copy
    if (images.length === 0 || data?.types.includes("text/plain")) return false;
    onImages(images);
    return true;
  });
  const changed = useEffectEvent(onChange);
  const handOut = useEffectEvent(onView);
  const start = useEffectEvent(() => initial);

  useEffect(() => {
    if (!parent.current) return;
    const view = new EditorView({
      parent: parent.current,
      state: EditorState.create({
        doc: start(),
        extensions: [
          history(),
          Prec.high(
            keymap.of([
              shortcut("Mod-b", commands.bold),
              shortcut("Mod-i", commands.italic),
              shortcut("Mod-k", commands.link),
              shortcut("Mod-m", commands.formula),
            ]),
          ),
          markdown({ base: markdownLanguage }),
          keymap.of([...defaultKeymap, ...historyKeymap]),
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({
            "aria-label": "Note",
            spellcheck: "true",
            autocorrect: "on",
            autocapitalize: "sentences",
          }),
          placeholder(HINT),
          look,
          EditorView.updateListener.of((update) => {
            if (update.docChanged) changed(update.state.doc.toString());
          }),
          EditorView.domEventHandlers({
            paste: (event) => takeImages(event.clipboardData),
            drop: (event, target) => {
              const at = target.posAtCoords({
                x: event.clientX,
                y: event.clientY,
              });
              if (at !== null && event.dataTransfer?.files.length)
                target.dispatch({ selection: { anchor: at } });
              return takeImages(event.dataTransfer);
            },
          }),
        ],
      }),
    });
    handOut(view);
    return () => {
      handOut(null);
      view.destroy();
    };
  }, []);

  return (
    <div
      ref={parent}
      className={cn("min-w-0 text-base md:text-sm", className)}
      {...props}
    />
  );
}
