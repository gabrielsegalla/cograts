import { getChatGPTUser } from "../../../chatgpt-auth";
import { getBindings } from "../../../../db/profiles";

export async function GET() {
  const user = await getChatGPTUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const row = await getBindings().DB.prepare("SELECT photo_key, photo_content_type FROM profiles WHERE id = ? LIMIT 1")
    .bind(user.userId)
    .first<{ photo_key: string | null; photo_content_type: string | null }>();
  if (!row?.photo_key) return new Response("Not found", { status: 404 });
  const object = await getBindings().UPLOADS.get(row.photo_key);
  if (!object) return new Response("Not found", { status: 404 });
  return new Response(object.body, { headers: { "Content-Type": row.photo_content_type ?? object.httpMetadata?.contentType ?? "image/jpeg", "Cache-Control": "private, max-age=300" } });
}
