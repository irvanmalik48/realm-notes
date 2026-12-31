import { describe, expect, it } from "vitest";
import { createLimiter, waitMessage } from "./rate-limit";

describe("createLimiter", () => {
  it("refuses attempts over the limit until the window ends", () => {
    const limiter = createLimiter({ max: 2, windowMs: 60_000 });
    expect(limiter.hit("a", 0)).toBe(0);
    expect(limiter.hit("a", 1_000)).toBe(0);
    expect(limiter.hit("a", 10_000)).toBe(50);
    expect(limiter.hit("a", 59_999)).toBe(1);
    expect(limiter.hit("a", 60_000)).toBe(0);
  });

  it("counts every key on its own", () => {
    const limiter = createLimiter({ max: 1, windowMs: 60_000 });
    expect(limiter.hit("a", 0)).toBe(0);
    expect(limiter.hit("b", 0)).toBe(0);
    expect(limiter.hit("a", 0)).toBe(60);
  });

  it("remembers a bounded number of keys", () => {
    const limiter = createLimiter({ max: 1, windowMs: 60_000, maxKeys: 3 });
    for (let i = 0; i < 10; i++) limiter.hit(`k${i}`, i);
    // The newest keys are still counted, the oldest were dropped
    expect(limiter.hit("k9", 10)).toBeGreaterThan(0);
    expect(limiter.hit("k0", 10)).toBe(0);
  });
});

describe("waitMessage", () => {
  it.each([
    [Number.NaN, "Too many attempts. Wait a minute and try again."],
    [0, "Too many attempts. Wait a minute and try again."],
    [1, "Too many attempts. Try again in 1 second."],
    [42, "Too many attempts. Try again in 42 seconds."],
    [61, "Too many attempts. Try again in 2 minutes."],
  ])("phrases %j", (seconds, message) => {
    expect(waitMessage(seconds)).toBe(message);
  });

  it.each([
    [
      "Too many account changes. Please try again later.",
      "Too many account changes. Try again in 42 seconds.",
    ],
    [
      "too many attempts; wait a minute and try again",
      "Too many attempts. Try again in 42 seconds.",
    ],
    ["", "Too many attempts. Try again in 42 seconds."],
    [undefined, "Too many attempts. Try again in 42 seconds."],
    [{}, "Too many attempts. Try again in 42 seconds."],
  ])("gives the reason from %j", (answer, message) => {
    expect(waitMessage(42, answer)).toBe(message);
  });
});
