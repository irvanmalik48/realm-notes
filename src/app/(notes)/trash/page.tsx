import type { Metadata } from "next";
import { Page } from "@/components/page";
import { toSignIn } from "@/lib/current-session";
import type { NotesPage } from "@/lib/notes";
import { userApi } from "@/lib/user-api";
import { TrashList } from "./trash-list";

export const metadata: Metadata = { title: "Trash" };

const SHOWN = 100;

export default async function TrashPage() {
  const list = await userApi<NotesPage>(`/v1/notes?trash=true&limit=${SHOWN}`);
  if (!list.ok && list.status === 401) toSignIn("/trash");

  return (
    <Page
      title="Trash"
      description="Notes stay here for 30 days and are then deleted for good."
    >
      {!list.ok ? (
        <p role="alert" className="text-sm text-destructive">
          {list.error}
        </p>
      ) : list.data.notes.length > 0 ? (
        <>
          <TrashList notes={list.data.notes} />
          {list.data.total > SHOWN ? (
            <p className="border-t pt-6 text-sm text-muted-foreground">
              These are the {SHOWN} notes deleted last, of {list.data.total}.
            </p>
          ) : null}
        </>
      ) : (
        <p className="border-t py-10 text-muted-foreground">
          The trash is empty.
        </p>
      )}
    </Page>
  );
}
