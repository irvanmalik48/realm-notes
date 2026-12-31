import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const store = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => store }));

const signOut = (headers: Record<string, string>) =>
  POST(
    new Request("https://notes.example/auth/sign-out", {
      method: "POST",
      headers,
    }),
  );

describe("sign-out", () => {
  beforeEach(() => vi.clearAllMocks());

  it("clears the session cookie and the cached images", async () => {
    const response = await signOut({ origin: "https://notes.example" });
    expect(response.status).toBe(303);
    expect(response.headers.get("clear-site-data")).toBe('"cache"');
    expect(store.set).toHaveBeenCalledWith(
      "__Host-realm_notes_session",
      "",
      expect.objectContaining({ maxAge: 0, path: "/", secure: true }),
    );
  });

  it.each([{ origin: "https://hq.example" }, { origin: "null" }, {}])(
    "leaves the session alone for %j",
    async (headers) => {
      const response = await signOut(headers as Record<string, string>);
      expect(response.status).toBe(403);
      expect(store.set).not.toHaveBeenCalled();
    },
  );
});
