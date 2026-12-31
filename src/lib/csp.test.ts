import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "./csp";

const directive = (policy: string, name: string) =>
  policy.split("; ").find((part) => part.startsWith(`${name} `));

describe("contentSecurityPolicy", () => {
  const api = "https://api.example";

  it("runs scripts by nonce only", () => {
    const policy = contentSecurityPolicy("abc", { api, development: false });
    expect(directive(policy, "script-src")).toBe(
      "script-src 'self' 'nonce-abc' 'strict-dynamic'",
    );
  });

  it("allows eval in development only", () => {
    const policy = contentSecurityPolicy("abc", { api, development: true });
    expect(directive(policy, "script-src")).toContain("'unsafe-eval'");
  });

  it("lets sign-out continue to realm-api and forbids framing", () => {
    const policy = contentSecurityPolicy("abc", { api, development: false });
    expect(directive(policy, "form-action")).toContain(api);
    expect(directive(policy, "frame-ancestors")).toBe("frame-ancestors 'none'");
  });
});
