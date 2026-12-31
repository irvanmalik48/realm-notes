import { failureResponse, userApi } from "@/lib/user-api";

export async function POST(request: Request) {
  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File))
    return Response.json({ error: "No image was sent." }, { status: 400 });
  const body = new FormData();
  body.set("file", file);
  const result = await userApi<{ id: string }>("/v1/notes/images", {
    method: "POST",
    body,
  });
  if (!result.ok) return failureResponse(result);
  return Response.json({ url: `/images/${result.data.id}` }, { status: 201 });
}
