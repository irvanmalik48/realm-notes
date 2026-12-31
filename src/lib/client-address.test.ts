import { describe, expect, it } from "vitest";
import { addressKey, clientAddress } from "./client-address";

describe("clientAddress", () => {
  const read = (init: Record<string, string>, onVercel = true) =>
    clientAddress(new Headers(init), onVercel);

  it("prefers the address of the connection to Vercel", () => {
    expect(
      read({
        "x-vercel-forwarded-for": "203.0.113.7",
        "x-real-ip": "203.0.113.8",
      }),
    ).toBe("203.0.113.7");
    expect(read({ "x-real-ip": "2001:db8::1" })).toBe("2001:db8::1");
  });

  it.each([
    {},
    { "x-vercel-forwarded-for": "" },
    { "x-vercel-forwarded-for": "203.0.113.7, 203.0.113.8" },
    { "x-vercel-forwarded-for": "203.0.113.7:443" },
    { "x-vercel-forwarded-for": "unknown" },
    { "cf-connecting-ip": "203.0.113.7" },
    { "x-forwarded-for": "203.0.113.7" },
  ])("knows no address from %j", (init) => {
    expect(read(init as Record<string, string>)).toBeNull();
  });

  it("believes no header away from Vercel", () => {
    expect(read({ "x-vercel-forwarded-for": "203.0.113.7" }, false)).toBeNull();
  });
});

describe("addressKey", () => {
  it.each([
    ["203.0.113.7", "203.0.113.7"],
    ["::ffff:203.0.113.7", "203.0.113.7"],
    ["2001:db8:1:2:3:4:5:6", "2001:db8:1:2"],
    ["2001:DB8:1:2::9", "2001:db8:1:2"],
    ["2001:0db8:0001:0002::", "2001:db8:1:2"],
    ["2001:db8::1", "2001:db8:0:0"],
    ["::1", "0:0:0:0"],
  ])("groups %s", (address, key) => {
    expect(addressKey(address)).toBe(key);
  });
});
