import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Page } from "@/components/page";
import { toSignIn } from "@/lib/current-session";
import type { Note, TagsAnswer } from "@/lib/notes";
import { userApi } from "@/lib/user-api";
import { NoteView } from "./note-view";

export const metadata: Metadata = { title: "Note" };

export default async function NotePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [result, tags] = await Promise.all([
    userApi<Note>(`/v1/notes/${encodeURIComponent(id)}`),
    userApi<TagsAnswer>("/v1/notes/tags"),
  ]);
  if (!result.ok) {
    if (result.status === 401) toSignIn(`/notes/${id}`);
    if (result.status === 404) notFound();
  }
  return (
    <Page compact back={{ href: "/", label: "Notes" }}>
      {result.ok ? (
        <NoteView
          key={id}
          loaded={result.data}
          knownTags={tags.ok ? tags.data.tags.map(({ name }) => name) : []}
        />
      ) : (
        <p role="alert" className="text-sm text-destructive">
          {result.error}
        </p>
      )}
    </Page>
  );
}
