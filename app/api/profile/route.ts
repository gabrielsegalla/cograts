import { getBindings, getProfileById } from "../../../db/profiles";
import { getAppUser, isSameOriginRequest } from "../../../lib/auth";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);

export async function GET() {
  const user = await getAppUser();
  if (!user) return Response.json({ error: "Faça login para continuar." }, { status: 401 });
  return Response.json({ profile: await getProfileById(user.userId) });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "Origem da solicitação inválida." }, { status: 403 });
  const user = await getAppUser();
  if (!user) return Response.json({ error: "Faça login para continuar." }, { status: 401 });
  if (await getProfileById(user.userId)) return Response.json({ error: "Seu cadastro já existe." }, { status: 409 });

  const form = await request.formData();
  const name = String(form.get("name") ?? "").trim().replace(/\s+/g, " ");
  const phone = String(form.get("phone") ?? "").replace(/\D/g, "");
  const age = Number(form.get("age"));
  const photo = form.get("photo");

  if (name.length < 2 || name.length > 80) return Response.json({ error: "Informe um nome válido." }, { status: 400 });
  if (phone.length < 10 || phone.length > 15) return Response.json({ error: "Informe um telefone válido com DDD." }, { status: 400 });
  if (!Number.isInteger(age) || age < 18 || age > 100) return Response.json({ error: "A competição é destinada a maiores de 18 anos." }, { status: 400 });

  let photoKey: string | null = null;
  let photoContentType: string | null = null;
  const bindings = getBindings();

  if (photo instanceof File && photo.size > 0) {
    if (photo.size > MAX_PHOTO_BYTES) return Response.json({ error: "A foto deve ter no máximo 5 MB." }, { status: 400 });
    if (!ALLOWED_PHOTO_TYPES.has(photo.type)) return Response.json({ error: "Envie uma foto JPG, PNG, WEBP ou HEIC." }, { status: 400 });
    photoContentType = photo.type;
    photoKey = `profile-photos/${encodeURIComponent(user.userId)}/${crypto.randomUUID()}`;
    await bindings.UPLOADS.put(photoKey, await photo.arrayBuffer(), { httpMetadata: { contentType: photo.type } });
  }

  try {
    const count = await bindings.DB.prepare("SELECT COUNT(*) AS total FROM profiles").first<{ total: number }>();
    const role = Number(count?.total ?? 0) === 0 ? "admin" : "athlete";
    await bindings.DB.prepare("INSERT INTO profiles (id, email, name, phone, age, photo_key, photo_content_type, participant_mode, payment_status, role) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, 'not_required', ?)")
      .bind(user.userId, user.email.toLowerCase(), name, phone, age, photoKey, photoContentType, role)
      .run();
  } catch (error) {
    if (photoKey) await bindings.UPLOADS.delete(photoKey);
    const message = error instanceof Error && error.message.toLowerCase().includes("unique") ? "Este telefone ou e-mail já está cadastrado." : "Não foi possível concluir o cadastro.";
    return Response.json({ error: message }, { status: 409 });
  }

  return Response.json({ profile: await getProfileById(user.userId) }, { status: 201 });
}
