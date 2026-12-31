import { describe, expect, it } from "vitest";
import { cleanTag, cleanTitle, noteName, plainExcerpt } from "./notes";

describe("cleaning", () => {
  it("matches what realm-api stores", () => {
    expect(cleanTitle("  Physics\nhomework ")).toBe("Physics homework");
    expect(cleanTitle("   ")).toBe("");
    expect(cleanTag(" #Two  Words ")).toBe("two-words");
    expect(cleanTag("a,b")).toBe("ab");
    expect(cleanTag("##")).toBe("");
  });
});

describe("plainExcerpt", () => {
  it("drops the Markdown and keeps the words", () => {
    expect(
      plainExcerpt(
        "# Plan\n\n- [x] **done** with [a link](https://a.test)\n> quote\n\n$E = mc^2$",
      ),
    ).toBe("Plan done with a link quote E = mc^2");
  });

  it("leaves out formula blocks and the lines of tables", () => {
    expect(
      plainExcerpt(
        "a\n\n$$\nx^2\n$$\n\n| b | c |\n|---|:-:|\n| d | e |\n\n$$\\int",
      ),
    ).toBe("a b c d e");
  });

  it("copes with a picture cut off at the end", () => {
    expect(plainExcerpt("Look ![a cat](/images/1234-56")).toBe("Look a cat");
  });
});

describe("noteName", () => {
  it("falls back to the first words", () => {
    expect(noteName({ title: "Title" }, "text")).toBe("Title");
    expect(noteName({ title: "" }, "# Some text")).toBe("Some text");
    expect(noteName({ title: "" })).toBe("Untitled note");
    expect(noteName({ title: "" }, "word ".repeat(30)).length).toBeLessThan(62);
  });
});
