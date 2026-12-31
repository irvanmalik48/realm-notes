"use client";

import {
  Bold,
  Code,
  Heading2,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListChecks,
  type LucideIcon,
  Sigma,
} from "lucide-react";
import { useRef } from "react";
import { TipButton } from "@/components/tip-button";
import { Button } from "@/components/ui/button";
import { type Edit, insertBlock, prefixLines, wrap } from "@/lib/markdown-edit";

export type Command = (text: string, start: number, end: number) => Edit;

/** A code or formula block for several lines or an empty line, and inline marks otherwise. */
const inlineOrBlock =
  (mark: string, fence: string): Command =>
  (text, start, end) => {
    const selected = text.slice(start, end);
    const lineStart = text.lastIndexOf("\n", start - 1) + 1;
    const onEmptyLine =
      start === end && /^\s*(?:\n|$)/.test(text.slice(lineStart));
    if (!onEmptyLine && !selected.includes("\n"))
      return wrap(text, start, end, mark);
    const at = fence.length + 1;
    return insertBlock(text, start, end, `${fence}\n${selected}\n${fence}`, [
      at,
      at + selected.length,
    ]);
  };

export const commands = {
  bold: (text, start, end) => wrap(text, start, end, "**"),
  italic: (text, start, end) => wrap(text, start, end, "_"),
  link: (text, start, end) => {
    const label = text.slice(start, end) || "text";
    const at = start + label.length + 3;
    return {
      from: start,
      to: end,
      insert: `[${label}](https://)`,
      select: [at, at + 8],
    };
  },
  formula: inlineOrBlock("$", "$$"),
} satisfies Record<string, Command>;

const buttons: {
  label: string;
  keys?: string;
  icon: LucideIcon;
  command: Command;
}[] = [
  {
    label: "Heading",
    icon: Heading2,
    command: (text, start, end) => prefixLines(text, start, end, "## "),
  },
  { label: "Bold", keys: "Ctrl+B", icon: Bold, command: commands.bold },
  { label: "Italic", keys: "Ctrl+I", icon: Italic, command: commands.italic },
  {
    label: "List",
    icon: List,
    command: (text, start, end) => prefixLines(text, start, end, "- "),
  },
  {
    label: "Checklist",
    icon: ListChecks,
    command: (text, start, end) => prefixLines(text, start, end, "- [ ] "),
  },
  { label: "Link", keys: "Ctrl+K", icon: Link2, command: commands.link },
  { label: "Code", icon: Code, command: inlineOrBlock("`", "```") },
  { label: "Formula", keys: "Ctrl+M", icon: Sigma, command: commands.formula },
];

export function Toolbar({
  onCommand,
  onImages,
}: {
  onCommand: (command: Command) => void;
  onImages: (files: File[]) => void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  return (
    <fieldset
      aria-label="Formatting"
      className="no-scrollbar flex min-w-0 overflow-x-auto max-lg:order-last max-lg:w-full"
    >
      {buttons.map(({ label, keys, icon: Icon, command }) => (
        <TipButton
          key={label}
          label={label}
          keys={keys}
          size="icon-sm"
          className="max-[24rem]:min-w-0 max-[24rem]:flex-1"
          onClick={() => onCommand(command)}
        >
          <Icon aria-hidden />
        </TipButton>
      ))}
      <Button variant="ghost" size="sm" onClick={() => picker.current?.click()}>
        <ImagePlus aria-hidden />
        <span className="max-[24rem]:sr-only">Picture</span>
      </Button>
      <input
        ref={picker}
        type="file"
        accept="image/*"
        multiple
        hidden
        aria-label="Pictures to add"
        onChange={(event) => {
          onImages([...(event.target.files ?? [])]);
          // The same file can then be picked again
          event.target.value = "";
        }}
      />
    </fieldset>
  );
}
