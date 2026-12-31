import { failureResponse, userFetch } from "@/lib/user-api";

const TYPES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);

/** Shows one of the user's own images; realm-api refuses everybody else's. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const result = await userFetch(`/v1/notes/images/${encodeURIComponent(id)}`);
  if (!result.ok) return failureResponse(result);
  const type = result.data.headers.get("content-type") ?? "";
  if (!TYPES.has(type)) return new Response(null, { status: 502 });
  return new Response(result.data.body, {
    headers: {
      "Content-Type": type,
      // An image never changes; signing out clears the browser's copy
      "Cache-Control": "private, max-age=86400, immutable",
      // Nobody else who signs in on this browser gets it from the cache either
      Vary: "Cookie",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
