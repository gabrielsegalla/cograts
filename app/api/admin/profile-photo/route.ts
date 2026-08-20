import { getChatGPTUser } from "../../../chatgpt-auth";
import { getBindings, requireAdminProfile } from "../../../../db/profiles";

export async function GET(request: Request) {
  const user = await getChatGPTUser();
  if (!user || !await requireAdminProfile(user.userId)) return new Response("Forbidden", { status: 403 });
  const userId = new URL(request.url).searchParams.get("user_id");
  if (!userId) return new Response("Bad request", { status: 400 });
  const row = await getBindings().DB.prepare("SELECT photo_key, photo_content_type FROM profiles WHERE id = ? LIMIT 1")
    .bind(userId)
    .first<{ photo_key: string | null; photo_content_type: string | null }>();
  if (!row?.photo_key) return new Response("Not found", { status: 404 });
  const object = await getBindings().UPLOADS.get(row.photo_key);
  if (!object) return new Response("Not found", { status: 404 });
  return new Response(object.body, { headers: { "Content-Type": row.photo_content_type ?? object.httpMetadata?.contentType ?? "image/jpeg", "Cache-Control": "private, max-age=300" } });
}
