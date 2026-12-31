import { describe, expect, it } from "vitest";
import { isForgedWrite } from "./request-guard";

const own = "https://notes.example";
const forged = (method: string, headers: Record<string, string>) =>
  isForgedWrite(method, new Headers(headers), own);

describe("isForgedWrite", () => {
  it("lets the app's own writes and every read through", () => {
    expect(forged("PATCH", { "sec-fetch-site": "same-origin" })).toBe(false);
    expect(forged("POST", { origin: own })).toBe(false);
    expect(forged("GET", { "sec-fetch-site": "cross-site" })).toBe(false);
  });

  it.each([
    { "sec-fetch-site": "same-site" },
    { "sec-fetch-site": "cross-site", origin: own },
    { origin: "https://hq.example" },
    { origin: "null" },
    {},
  ])("refuses a write with %j", (headers) => {
    expect(forged("POST", headers as Record<string, string>)).toBe(true);
  });
});
