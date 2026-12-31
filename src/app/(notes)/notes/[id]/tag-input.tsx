"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxItem,
  ComboboxList,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import { cleanTag, MAX_TAG, MAX_TAGS } from "@/lib/notes";

/** Picks from the tags other notes have, or adds a new one. */
export function TagInput({
  tags,
  known,
  onChange,
}: {
  tags: string[];
  known: string[];
  onChange: (tags: string[]) => void;
}) {
  const [text, setText] = useState("");
  const anchor = useComboboxAnchor();
  const typed = cleanTag(text);
  const full = tags.length >= MAX_TAGS;
  const all = [...new Set([...known, ...tags])].sort();
  const items = all.filter((tag) => tag.includes(typed));
  if (typed && !all.includes(typed)) items.unshift(typed);

  const change = (next: string[]) => {
    setText("");
    onChange(next.slice(0, MAX_TAGS));
  };
  const addTyped = () => {
    if (typed && !tags.includes(typed)) change([...tags, typed]);
    else setText("");
  };

  return (
    <Combobox
      multiple
      autoHighlight
      items={items}
      filter={null}
      value={tags}
      onValueChange={(next, { reason }) => {
        // Escape would remove every tag
        if (reason !== "escape-key") change(next);
      }}
      inputValue={text}
      onInputValueChange={(next, { reason }) => {
        // Clicking elsewhere would throw away what is typed, which onBlur adds
        if (reason === "input-change" || reason === "escape-key") setText(next);
      }}
    >
      <ComboboxChips
        ref={anchor}
        className="min-h-8 w-fit max-w-full border-transparent bg-transparent px-0 py-0.5 shadow-none has-data-[slot=combobox-chip]:px-0 dark:bg-transparent"
      >
        {tags.map((tag) => (
          <ComboboxChip key={tag} className="h-6 max-w-full text-sm">
            <span className="truncate">#{tag}</span>
          </ComboboxChip>
        ))}
        <ComboboxChipsInput
          placeholder={full ? "" : "Add a tag"}
          aria-label="Add a tag"
          disabled={full}
          maxLength={MAX_TAG}
          autoCapitalize="none"
          enterKeyHint="done"
          className="h-7 min-w-24 bg-transparent text-base placeholder:text-muted-foreground md:text-sm"
          onKeyDown={(event) => {
            if (event.key !== "," || event.nativeEvent.isComposing) return;
            event.preventDefault();
            addTyped();
          }}
          onBlur={(event) => {
            const into = event.relatedTarget;
            // Choosing from the list adds that tag instead
            if (!into?.closest("[data-slot=combobox-content]")) addTyped();
          }}
        />
      </ComboboxChips>
      <ComboboxContent
        anchor={anchor}
        className="data-[chips=true]:min-w-56 w-56"
      >
        <ComboboxList>
          {items.map((tag) => (
            <ComboboxItem key={tag} value={tag}>
              {all.includes(tag) ? (
                <span className="truncate">#{tag}</span>
              ) : (
                <>
                  <Plus aria-hidden />
                  <span className="truncate">Add #{tag}</span>
                </>
              )}
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
