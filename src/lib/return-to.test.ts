import { describe, expect, it } from "vitest";
import { safeReturnTo } from "./return-to";

describe("safeReturnTo", () => {
  it.each(["/admin", "/admin/users?q=a%20b#top", "/"])("keeps %j", (path) => {
    expect(safeReturnTo(path)).toBe(path);
  });

  it.each([
    null,
    "",
    "admin",
    "https://evil.test",
    "//evil.test",
    "/\\evil.test",
    "/\t/evil.test",
    "/\n/evil.test",
    "/\t\\evil.test",
    "/.//evil.test",
    "/x/..//evil.test",
  ])("rejects %j", (value) => {
    expect(safeReturnTo(value)).toBe("/");
  });
});
