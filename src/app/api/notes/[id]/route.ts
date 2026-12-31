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
  const result = await userApi<Note>(path);
  if (!result.ok) return failureResponse(result);
  const note = result.data;
  if (
    note.is_pinned ||
    note.version > 1 ||
    note.title ||
    note.content ||
    note.tags.length > 0
  )
    return Response.json({ error: "The note is not empty." }, { status: 409 });
  for (const step of [path, `${path}?permanent=true`]) {
    const removed = await userApi(step, { method: "DELETE" });
    if (!removed.ok) return failureResponse(removed);
  }
  return new Response(null, { status: 204 });
}
