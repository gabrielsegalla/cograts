import { getChatGPTUser } from "../../../chatgpt-auth";
import { getBindings, getProfileById } from "../../../../db/profiles";
import { createSession, hashPassword, isSameOriginRequest, isValidEmail, normalizeEmail, sessionCookieHeader } from "../../../../lib/auth";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "Origem da solicitação inválida." }, { status: 403 });
  const form = await request.formData();
  const email = normalizeEmail(String(form.get("email") ?? ""));
  const password = String(form.get("password") ?? "");
  const name = String(form.get("name") ?? "").trim().replace(/\s+/g, " ");
  const phone = String(form.get("phone") ?? "").replace(/\D/g, "");
  const age = Number(form.get("age"));
  const photo = form.get("photo");

  if (!isValidEmail(email)) return Response.json({ error: "Informe um e-mail válido." }, { status: 400 });
  if (password.length < 8 || password.length > 128) return Response.json({ error: "A senha deve ter entre 8 e 128 caracteres." }, { status: 400 });
  if (name.length < 2 || name.length > 80) return Response.json({ error: "Informe um nome válido." }, { status: 400 });
  if (phone.length < 10 || phone.length > 15) return Response.json({ error: "Informe um telefone válido com DDD." }, { status: 400 });
  if (!Number.isInteger(age) || age < 18 || age > 100) return Response.json({ error: "A competição é destinada a maiores de 18 anos." }, { status: 400 });

  const bindings = getBindings();
  const platformUser = await getChatGPTUser();
  const platformProfile = platformUser ? await bindings.DB.prepare("SELECT id, email, photo_key FROM profiles WHERE id = ? LIMIT 1").bind(platformUser.userId).first<{ id: string; email: string; photo_key: string | null }>() : null;
  const profileByEmail = await bindings.DB.prepare("SELECT id, email, photo_key FROM profiles WHERE email = ? LIMIT 1").bind(email).first<{ id: string; email: string; photo_key: string | null }>();
  if (profileByEmail && profileByEmail.id !== platformProfile?.id) return Response.json({ error: "Este e-mail já está cadastrado. Entre pelo acesso original para definir uma senha." }, { status: 409 });
  const legacyProfile = platformProfile ?? profileByEmail;
  const existingAccount = await bindings.DB.prepare("SELECT id FROM accounts WHERE email = ? OR id = ? LIMIT 1").bind(email, legacyProfile?.id ?? "").first<{ id: string }>();
  if (existingAccount) return Response.json({ error: "Este e-mail já possui uma conta. Entre com sua senha." }, { status: 409 });

  let photoKey: string | null = null;
  let photoContentType: string | null = null;
  const userId = legacyProfile?.id ?? crypto.randomUUID();
  if (photo instanceof File && photo.size > 0) {
    if (photo.size > MAX_PHOTO_BYTES) return Response.json({ error: "A foto deve ter no máximo 5 MB." }, { status: 400 });
    if (!ALLOWED_PHOTO_TYPES.has(photo.type)) return Response.json({ error: "Envie uma foto JPG, PNG, WEBP ou HEIC." }, { status: 400 });
    photoContentType = photo.type;
    photoKey = `profile-photos/${encodeURIComponent(userId)}/${crypto.randomUUID()}`;
    await bindings.UPLOADS.put(photoKey, await photo.arrayBuffer(), { httpMetadata: { contentType: photo.type } });
  }

  try {
    const passwordHash = await hashPassword(password);
    const session = await createSession();
    const statements = [
      bindings.DB.prepare("INSERT INTO accounts (id, email, password_hash) VALUES (?, ?, ?)").bind(userId, email, passwordHash),
      bindings.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").bind(session.tokenHash, userId, session.expiresAt),
    ];

    if (legacyProfile) {
      statements.push(bindings.DB.prepare("UPDATE profiles SET email = ?, name = ?, phone = ?, age = ?, photo_key = COALESCE(?, photo_key), photo_content_type = COALESCE(?, photo_content_type), updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(email, name, phone, age, photoKey, photoContentType, userId));
    } else {
      const count = await bindings.DB.prepare("SELECT COUNT(*) AS total FROM profiles").first<{ total: number }>();
      const role = Number(count?.total ?? 0) === 0 ? "admin" : "athlete";
      statements.push(bindings.DB.prepare("INSERT INTO profiles (id, email, name, phone, age, photo_key, photo_content_type, participant_mode, payment_status, role) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, 'not_required', ?)").bind(userId, email, name, phone, age, photoKey, photoContentType, role));
    }

    await bindings.DB.batch(statements);
    const profile = await getProfileById(userId);
    const response = Response.json({ profile }, { status: 201, headers: { "Cache-Control": "no-store" } });
    response.headers.append("Set-Cookie", sessionCookieHeader(request, session.token));
    if (legacyProfile?.photo_key && photoKey && legacyProfile.photo_key !== photoKey) await bindings.UPLOADS.delete(legacyProfile.photo_key);
    return response;
  } catch (error) {
    if (photoKey) await bindings.UPLOADS.delete(photoKey);
    const duplicate = error instanceof Error && error.message.toLowerCase().includes("unique");
    return Response.json({ error: duplicate ? "Este telefone ou e-mail já está cadastrado." : "Não foi possível criar a conta." }, { status: duplicate ? 409 : 500 });
  }
}
