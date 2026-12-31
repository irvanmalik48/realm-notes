/** What realm-api accepts, checked here too so that people hear about it while typing. */
export const MAX_TITLE = 200;

export const MAX_TAGS = 10;
export const MAX_TAG = 40;

export type Draft = { title: string; content: string; tags: string[] };

export type Note = Draft & {
  id: string;
  version: number;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
};

export type NoteSummary = Omit<Note, "content" | "version"> & {
  excerpt: string;
};

export type NotesPage = { notes: NoteSummary[]; total: number };
export type TagsAnswer = { tags: { name: string; count: number }[] };

/** The form realm-api stores a title in. */
export const cleanTitle = (title: string) =>
  title.trim().split(/\s+/).join(" ");

/** The form realm-api stores a tag in; empty when nothing is left of it. */
export const cleanTag = (tag: string) =>
  tag
    .trim()
    .replace(/^#+/, "")
    .trim()
    .split(/\s+/)
    .join("-")
    .replaceAll(",", "")
    .toLowerCase();

export const sameDraft = (a: Draft, b: Draft) =>
  a.title === b.title &&
  a.content === b.content &&
  a.tags.join() === b.tags.join();

/** Turns the start of a note's Markdown into a line of plain text for lists. */
export function plainExcerpt(markdown: string): string {
  return (
    markdown
      // Formulas and tables of their own say little in one line
      .replace(/\$\$[\s\S]*?(?:\$\$|$)/g, " ")
      .replace(/^[ \t|:-]+$/gm, "")
      .replace(/^[ \t]*\|.*$/gm, (row) => row.replaceAll("|", " "))
      // A picture whose address was cut off at the end counts too
      .replace(/!\[([^\]]*)\]\([^)]*(?:\)|$)/g, "$1")
      .replace(/\[([^\]]*)\]\([^)]*(?:\)|$)/g, "$1")
      .replace(/^\s*(?:#{1,6}|[>\-*+]|\d+\.)\s+/gm, "")
      .replace(/^\s*\[[ x]\]\s+/gim, "")
      .replace(/`{3}\w*|[*`~]+|\$\$?/g, "")
      .split(/\s+/)
      .join(" ")
      .trim()
  );
}

/** A name for a note without a title: its first words. */
export function noteName(note: { title: string }, excerpt = ""): string {
  if (note.title) return note.title;
  const words = plainExcerpt(excerpt);
  return words.length > 60
    ? `${words.slice(0, 60).trimEnd()}…`
    : words || "Untitled note";
}
