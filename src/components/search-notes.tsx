"use client";

import { LoaderCircle, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { listHref } from "@/lib/note-list";

const DELAY_MS = 350;

/** Searches while typing. The address keeps the search, so reloading and going back work. */
export function SearchNotes({ q, tag }: { q: string; tag: string }) {
  const router = useRouter();
  const [text, setText] = useState(q);
  const [asked, setAsked] = useState(q);
  const [known, setKnown] = useState(q);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const input = useRef<HTMLInputElement>(null);

  // The address changed by something else than this field, such as "Show all notes"
  if (q !== known) {
    setKnown(q);
    if (q !== asked) {
      setText(q);
      setAsked(q);
    }
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  const search = (value: string) => {
    clearTimeout(timer.current);
    const term = value.trim();
    if (term === asked) return;
    setAsked(term);
    startTransition(() =>
      router.replace(listHref({ q: term, tag }), { scroll: false }),
    );
  };

  return (
    <search className="min-w-0 flex-1 sm:max-w-md">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          search(text);
        }}
      >
        <InputGroup>
          <InputGroupAddon>
            {pending ? (
              <LoaderCircle className="animate-spin" aria-hidden />
            ) : (
              <Search aria-hidden />
            )}
          </InputGroupAddon>
          <InputGroupInput
            ref={input}
            value={text}
            onChange={(event) => {
              const { value } = event.target;
              setText(value);
              clearTimeout(timer.current);
              timer.current = setTimeout(() => search(value), DELAY_MS);
            }}
            placeholder={tag ? `Search in #${tag}` : "Search your notes"}
            aria-label="Search your notes"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={200}
          />
          {text ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                aria-label="Clear the search"
                onClick={() => {
                  setText("");
                  search("");
                  input.current?.focus();
                }}
              >
                <X aria-hidden />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
      </form>
    </search>
  );
}
