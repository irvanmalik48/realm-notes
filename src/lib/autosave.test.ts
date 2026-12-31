import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAutosave, type SaveResult, type SaveStatus } from "./autosave";
import type { Draft } from "./notes";

const draft = (content: string): Draft => ({ title: "", content, tags: [] });
const saved = (version: number): SaveResult => ({
  ok: true,
  stored: { id: "n1", version },
});
const failure = (status: number, retryAfter?: number): SaveResult => ({
  ok: false,
  status,
  error: `error ${status}`,
  retryAfter,
});

function setup() {
  const save = vi.fn<(d: Draft, s: unknown) => Promise<SaveResult>>();
  const load = vi.fn();
  const statuses: SaveStatus[] = [];
  const autosave = createAutosave({
    stored: { id: "n1", version: 1 },
    initial: draft("old"),
    save,
    load,
    onStatus: (status) => statuses.push(status),
    delayMs: 100,
  });
  return { autosave, save, load, last: () => statuses.at(-1) };
}

describe("autosave", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("saves once typing pauses, with the latest text", async () => {
    const t = setup();
    t.save.mockResolvedValue(saved(2));
    t.autosave.change(draft("a"));
    await vi.advanceTimersByTimeAsync(60);
    t.autosave.change(draft("ab"));
    await vi.advanceTimersByTimeAsync(60);
    expect(t.save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(60);
    expect(t.save.mock.calls).toEqual([
      [draft("ab"), { id: "n1", version: 1 }],
    ]);
    expect(t.last()).toEqual({ state: "saved" });
  });

  it("never sends two requests at once and keeps what was typed meanwhile", async () => {
    const t = setup();
    let answer: (result: SaveResult) => void = () => {};
    t.save.mockImplementationOnce(() => new Promise((r) => (answer = r)));
    t.save.mockResolvedValue(saved(3));
    t.autosave.change(draft("first"));
    await vi.advanceTimersByTimeAsync(100);
    t.autosave.change(draft("second"));
    await vi.advanceTimersByTimeAsync(500);
    expect(t.save).toHaveBeenCalledTimes(1);
    answer(saved(2));
    await vi.advanceTimersByTimeAsync(200);
    expect(t.save.mock.calls[1]).toEqual([
      draft("second"),
      { id: "n1", version: 2 },
    ]);
    expect(t.autosave.isDirty()).toBe(false);
  });

  it("tries again after an outage, and not before it may", async () => {
    const t = setup();
    t.save.mockRejectedValueOnce(new TypeError("offline"));
    t.save.mockResolvedValueOnce(failure(429, 20));
    t.save.mockResolvedValue(saved(2));
    t.autosave.change(draft("a"));
    await vi.advanceTimersByTimeAsync(100);
    expect(t.last()).toMatchObject({ state: "failed", retrying: true });
    await vi.advanceTimersByTimeAsync(3_000);
    expect(t.save).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(19_000);
    expect(t.save).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(t.last()).toEqual({ state: "saved" });
  });

  it("waits for a change when the text itself is refused", async () => {
    const t = setup();
    t.save.mockResolvedValue(failure(400));
    t.autosave.change(draft("a"));
    await vi.advanceTimersByTimeAsync(120_000);
    expect(t.save).toHaveBeenCalledTimes(1);
    expect(t.last()).toMatchObject({ state: "failed", retrying: false });
  });

  it("keeps the text when signed out, and saves it on request later", async () => {
    const t = setup();
    t.save.mockResolvedValueOnce(failure(401));
    t.save.mockResolvedValue(saved(2));
    t.autosave.change(draft("a"));
    await vi.advanceTimersByTimeAsync(100);
    expect(t.last()).toEqual({ state: "signed-out" });
    await t.autosave.flush();
    expect(t.last()).toEqual({ state: "saved" });
  });

  it("stops at a conflict until told to overwrite the newer version", async () => {
    const t = setup();
    t.save.mockResolvedValueOnce(failure(409));
    t.save.mockResolvedValue(saved(6));
    t.load.mockResolvedValue({ ...draft("theirs"), id: "n1", version: 5 });
    t.autosave.change(draft("mine"));
    await vi.advanceTimersByTimeAsync(100);
    expect(t.last()).toEqual({ state: "conflict" });
    t.autosave.change(draft("mine too"));
    await vi.advanceTimersByTimeAsync(60_000);
    expect(t.save).toHaveBeenCalledTimes(1);

    await t.autosave.overwrite();
    expect(t.save.mock.calls[1]).toEqual([
      draft("mine too"),
      { id: "n1", version: 5 },
    ]);
    expect(t.last()).toEqual({ state: "saved" });
  });

  it("does not call its own lost save a conflict", async () => {
    const t = setup();
    t.save.mockResolvedValueOnce(failure(409));
    t.load.mockResolvedValue({ ...draft("mine"), id: "n1", version: 2 });
    t.autosave.change(draft("mine"));
    await vi.advanceTimersByTimeAsync(100);
    expect(t.last()).toEqual({ state: "saved" });
  });
});
