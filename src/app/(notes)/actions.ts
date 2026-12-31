"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { toSignIn } from "@/lib/current-session";
import type { Note } from "@/lib/notes";
import { type ApiFailure, userApi } from "@/lib/user-api";

export type ActionResult = { error?: string };

const notePath = (id: string) => `/v1/notes/${encodeURIComponent(id)}`;

function refused(failure: ApiFailure, returnTo: string): ActionResult {
  if (failure.status === 401) toSignIn(returnTo);
  return { error: failure.error };
}

export async function createNote(tag?: string): Promise<ActionResult> {
  const result = await userApi<Note>("/v1/notes", {
    method: "POST",
    body: JSON.stringify({ tags: tag ? [tag] : [] }),
  });
  if (!result.ok) return refused(result, "/");
  redirect(`/notes/${result.data.id}`);
}

export async function pinNote(
  id: string,
  isPinned: boolean,
): Promise<ActionResult> {
  const result = await userApi(notePath(id), {
    method: "PATCH",
    body: JSON.stringify({ is_pinned: isPinned }),
  });
  return result.ok ? {} : refused(result, `/notes/${id}`);
}

export async function trashNote(id: string): Promise<ActionResult> {
  const result = await userApi(notePath(id), { method: "DELETE" });
  return result.ok ? {} : refused(result, `/notes/${id}`);
}

export async function restoreNote(id: string): Promise<ActionResult> {
  const result = await userApi(`${notePath(id)}/restore`, { method: "POST" });
  if (!result.ok) return refused(result, "/trash");
  revalidatePath("/trash");
  return {};
}

export async function deleteNote(id: string): Promise<ActionResult> {
  const result = await userApi(`${notePath(id)}?permanent=true`, {
    method: "DELETE",
  });
  if (!result.ok) return refused(result, "/trash");
  revalidatePath("/trash");
  return {};
}
