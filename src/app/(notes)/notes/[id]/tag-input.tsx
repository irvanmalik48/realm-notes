"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { cleanTag, MAX_TAG, MAX_TAGS } from "@/lib/notes";

export function TagInput({
  tags,
  onChange,
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
}) {
  const [text, setText] = useState("");

  const add = () => {
    const tag = cleanTag(text);
    setText("");
    if (tag && !tags.includes(tag)) onChange([...tags, tag]);
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-sm">
      {tags.map((tag) => (
        <span
          key={tag}
          className="inline-flex max-w-full items-center rounded-md bg-secondary pl-2"
        >
          <span className="truncate">#{tag}</span>
          <button
            type="button"
            aria-label={`Remove the tag ${tag}`}
            onClick={() => onChange(tags.filter((other) => other !== tag))}
            className="rounded-md p-1.5 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <X className="size-3" aria-hidden />
          </button>
        </span>
      ))}
      {tags.length < MAX_TAGS ? (
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          onBlur={add}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault();
              add();
            } else if (event.key === "Backspace" && text === "")
              onChange(tags.slice(0, -1));
          }}
          placeholder="Add a tag"
          aria-label="Add a tag"
          maxLength={MAX_TAG}
          autoCapitalize="none"
          enterKeyHint="done"
          className="h-7 w-28 rounded-md bg-transparent px-1.5 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50 first:-ml-1.5 md:text-sm"
        />
      ) : null}
    </div>
  );
}
