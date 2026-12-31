import type { NoteSummary } from "@/lib/notes";

export type NoteGroup = { label: string; notes: NoteSummary[] };

/** Splits a list into the pinned notes and then one group per month, in the list's order. */
export function groupNotes(
  notes: NoteSummary[],
  timeZone: string,
): NoteGroup[] {
  const month = new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone,
  });
  const groups: NoteGroup[] = [];
  for (const note of notes) {
    const label = note.is_pinned
      ? "Pinned"
      : month.format(new Date(note.updated_at));
    const last = groups.at(-1);
    if (last?.label === label) last.notes.push(note);
    else groups.push({ label, notes: [note] });
  }
  return groups;
}

/** The address of the list with these filters; those that are empty are left out. */
export function listHref(filters: { q?: string; tag?: string; page?: number }) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.tag) params.set("tag", filters.tag);
  if (filters.page && filters.page > 1)
    params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `/?${query}` : "/";
}
