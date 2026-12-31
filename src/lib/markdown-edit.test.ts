import { describe, expect, it } from "vitest";
import {
  type Edit,
  insertBlock,
  prefixLines,
  toggleTask,
  wrap,
} from "./markdown-edit";

/** Applies an edit and marks the new selection with brackets. */
const apply = (text: string, { from, to, insert, select }: Edit) => {
  const next = text.slice(0, from) + insert + text.slice(to);
  const [a, b] = select;
  return `${next.slice(0, a)}[${next.slice(a, b)}]${next.slice(b)}`;
};

describe("wrap", () => {
  it("adds and removes markers", () => {
    expect(apply("a word b", wrap("a word b", 2, 6, "**"))).toBe(
      "a **[word]** b",
    );
    expect(apply("a **word** b", wrap("a **word** b", 4, 8, "**"))).toBe(
      "a [word] b",
    );
    expect(apply("", wrap("", 0, 0, "$"))).toBe("$[]$");
  });
});

describe("prefixLines", () => {
  it("covers whole lines", () => {
    expect(
      apply("one\ntwo\nthree", prefixLines("one\ntwo\nthree", 1, 5, "- ")),
    ).toBe("[- one\n- two]\nthree");
    expect(apply("- one", prefixLines("- one", 3, 3, "- "))).toBe("one[]");
    expect(apply("", prefixLines("", 0, 0, "- "))).toBe("- []");
  });
});

describe("insertBlock", () => {
  it("keeps the block apart from the text around it", () => {
    const text = "before after";
    expect(apply(text, insertBlock(text, 7, 7, "$$\n\n$$", [3, 3]))).toBe(
      "before \n\n$$\n[]\n$$\n\nafter",
    );
    expect(apply("", insertBlock("", 0, 0, "x", [0, 1]))).toBe("[x]\n\n");
  });
});

describe("toggleTask", () => {
  it("flips the item that starts at the offset", () => {
    const text = "- [ ] a\n  1. [X] b";
    const flip = (offset: number) => {
      const edit = toggleTask(text, offset);
      return (
        edit && text.slice(0, edit.from) + edit.insert + text.slice(edit.to)
      );
    };
    expect(flip(0)).toBe("- [x] a\n  1. [X] b");
    expect(flip(10)).toBe("- [ ] a\n  1. [ ] b");
    expect(flip(3)).toBeNull();
  });
});
