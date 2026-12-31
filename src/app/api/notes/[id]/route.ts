import type { Note } from "@/lib/notes";
import { failureResponse, userApi } from "@/lib/user-api";

type Context = { params: Promise<{ id: string }> };

const pathOf = async ({ params }: Context) =>
  `/v1/notes/${encodeURIComponent((await params).id)}`;

export async function GET(_request: Request, context: Context) {
  const result = await userApi<Note>(await pathOf(context));
  return result.ok ? Response.json(result.data) : failureResponse(result);
}

export async function PATCH(request: Request, context: Context) {
  const result = await userApi<Note>(await pathOf(context), {
    method: "PATCH",
    body: await request.text(),
  });
  if (!result.ok) return failureResponse(result);
  const { id, version } = result.data;
  return Response.json({ id, version });
}

/** Removes a new note that was left without anything ever being written in it. */
export async function DELETE(_request: Request, context: Context) {
  const path = await pathOf(context);
  // Nothing can be written in the trash, so what is checked there is what gets deleted
  const trashed = await userApi(path, { method: "DELETE" });
  if (!trashed.ok) return failureResponse(trashed);
  const result = await userApi<Note>(path);
  if (!result.ok) return failureResponse(result);
  const { version, title, content, tags, is_pinned } = result.data;
  if (version > 1 || title || content || tags.length > 0 || is_pinned) {
    const restored = await userApi(`${path}/restore`, { method: "POST" });
    if (!restored.ok) return failureResponse(restored);
    return Response.json({ error: "The note is not empty." }, { status: 409 });
  }
  const removed = await userApi(`${path}?permanent=true`, { method: "DELETE" });
  return removed.ok
    ? new Response(null, { status: 204 })
    : failureResponse(removed);
}
