import { describe, expect, it } from "vitest";
import { groupNotes, listHref } from "./note-list";
import type { NoteSummary } from "./notes";

const note = (id: string, updated_at: string, is_pinned = false) =>
  ({ id, updated_at, is_pinned }) as NoteSummary;

describe("groupNotes", () => {
  it("puts pinned notes first and splits the rest by the reader's month", () => {
    const notes = [
      note("a", "2026-01-05T00:00:00Z", true),
      note("b", "2026-12-31T20:00:00Z"),
      note("c", "2026-12-02T00:00:00Z"),
    ];
    const labels = (zone: string) =>
      groupNotes(notes, zone).map((g) => [g.label, g.notes.length]);
    expect(labels("UTC")).toEqual([
      ["Pinned", 1],
      ["December 2026", 2],
    ]);
    expect(labels("Asia/Jakarta")).toEqual([
      ["Pinned", 1],
      ["January 2027", 1],
      ["December 2026", 1],
    ]);
  });
});

describe("listHref", () => {
  it("keeps only the filters in use", () => {
    expect(listHref({})).toBe("/");
    expect(listHref({ q: "a b", tag: "", page: 1 })).toBe("/?q=a+b");
    expect(listHref({ tag: "c++", page: 2 })).toBe("/?tag=c%2B%2B&page=2");
  });
});
