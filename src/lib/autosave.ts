import { type Draft, sameDraft } from "@/lib/notes";

export type SaveStatus =
  | { state: "saved" }
  | { state: "unsaved" }
  | { state: "saving" }
  /** Not stored yet; `retrying` tells whether another attempt comes on its own. */
  | { state: "failed"; error: string; retrying: boolean }
  | { state: "signed-out" }
  /** The note was changed elsewhere, so somebody has to choose a version. */
  | { state: "conflict" };

export type Stored = { id: string; version: number };

export type SaveResult =
  | { ok: true; stored: Stored }
  | { ok: false; status: number; error: string; retryAfter?: number };

type Options = {
  /** The note as it was loaded. */
  stored: Stored;
  initial: Draft;
  /** Writes the text over that version of the note. */
  save: (draft: Draft, stored: Stored) => Promise<SaveResult>;
  /** Reads the newest version of the note. */
  load: (id: string) => Promise<(Draft & Stored) | null>;
  onStatus: (status: SaveStatus) => void;
  delayMs?: number;
};

const RETRY_MS = [3_000, 10_000, 30_000];

const isTemporary = (status: number) =>
  status === 0 || status === 408 || status === 429 || status >= 500;

/**
 * Saves a note while it is being written: one request at a time, always with the latest
 * text, and never over a version it has not seen.
 */
export function createAutosave({
  stored,
  initial,
  save,
  load,
  onStatus,
  delayMs = 800,
}: Options) {
  let current = stored;
  let latest = initial;
  let safe = initial;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | null = null;
  let attempts = 0;
  let status: SaveStatus = { state: "saved" };

  const report = (next: SaveStatus) => {
    status = next;
    onStatus(next);
  };
  const isDirty = () => !sameDraft(latest, safe);

  const schedule = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => void flush(), ms);
  };

  const succeed = (sent: Draft, result: Stored) => {
    current = result;
    safe = sent;
    attempts = 0;
    if (isDirty()) {
      report({ state: "unsaved" });
      schedule(delayMs);
    } else report({ state: "saved" });
  };

  const attempt = async () => {
    const sent = latest;
    report({ state: "saving" });
    const result = await save(sent, current).catch(
      (): SaveResult => ({
        ok: false,
        status: 0,
        error: "You seem to be offline.",
      }),
    );
    if (result.ok) return succeed(sent, result.stored);

    if (result.status === 401) return report({ state: "signed-out" });
    if (result.status === 409) {
      // An earlier attempt may have been stored although its answer never arrived
      const newest = await load(current.id).catch(() => null);
      if (newest && sameDraft(newest, sent)) return succeed(sent, newest);
      return report({ state: "conflict" });
    }
    const retrying = isTemporary(result.status);
    report({ state: "failed", error: result.error, retrying });
    if (retrying) {
      const backoff = RETRY_MS[Math.min(attempts, RETRY_MS.length - 1)];
      attempts += 1;
      schedule(Math.max(backoff, (result.retryAfter ?? 0) * 1000));
    }
  };

  /** Saves now if there is anything to save. */
  function flush(): Promise<void> {
    clearTimeout(timer);
    if (running) return running;
    if (!isDirty() || status.state === "conflict") return Promise.resolve();
    running = attempt().finally(() => {
      running = null;
    });
    return running;
  }

  return {
    change(draft: Draft) {
      latest = draft;
      if (status.state === "conflict") return;
      if (!isDirty() && !running) {
        clearTimeout(timer);
        report({ state: "saved" });
        return;
      }
      if (!running) report({ state: "unsaved" });
      schedule(delayMs);
    },
    flush,
    /** Settles a conflict by writing this text over the newer version. */
    async overwrite() {
      if (status.state !== "conflict") return;
      const newest = await load(current.id).catch(() => null);
      if (!newest) return;
      current = { id: newest.id, version: newest.version };
      safe = {
        title: newest.title,
        content: newest.content,
        tags: newest.tags,
      };
      report({ state: isDirty() ? "unsaved" : "saved" });
      await flush();
    },
    isDirty,
    dispose: () => clearTimeout(timer),
  };
}
