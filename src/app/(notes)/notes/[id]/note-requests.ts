import type { SaveResult, Stored } from "@/lib/autosave";
import type { Draft, Note } from "@/lib/notes";

const address = (id: string) => `/api/notes/${id}`;

/** Browsers refuse larger requests that may outlive their page. */
const KEEPALIVE_LIMIT = 60_000;

export async function saveNote(
  draft: Draft,
  { id, version }: Stored,
): Promise<SaveResult> {
  const body = JSON.stringify({ ...draft, version });
  const response = await fetch(address(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body,
    // Closing the tab right after typing should not lose the last words
    keepalive: new Blob([body]).size < KEEPALIVE_LIMIT,
  });
  const answer = await response.json().catch(() => ({}));
  if (response.ok) return { ok: true, stored: answer };
  return {
    ok: false,
    status: response.status,
    error: answer.error ?? "The note could not be saved.",
    retryAfter: Number(response.headers.get("retry-after")) || undefined,
  };
}

export async function fetchNote(id: string): Promise<Note | null> {
  const response = await fetch(address(id)).catch(() => null);
  return response?.ok ? response.json() : null;
}

/** Removes a note that was started and left empty. */
export const discardEmpty = (id: string) =>
  fetch(address(id), { method: "DELETE", keepalive: true }).catch(() => null);
