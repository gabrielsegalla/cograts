import { getBindings, getProfileById } from "../../../../db/profiles";
import { createSession, isSameOriginRequest, isValidEmail, normalizeEmail, sessionCookieHeader, verifyPassword } from "../../../../lib/auth";

const DUMMY_HASH = "pbkdf2-sha256$600000$Y29ncmF0cy1kdW1teS1zYWx0$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_SECONDS = 15 * 60;

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "Origem da solicitação inválida." }, { status: 403 });
  const body = await request.json().catch(() => null) as { email?: string; password?: string } | null;
  const email = normalizeEmail(body?.email ?? "");
  const password = body?.password ?? "";
  if (!isValidEmail(email) || password.length < 1 || password.length > 128) return invalidCredentials();

  const bindings = getBindings();
  const account = await bindings.DB.prepare("SELECT id, email, password_hash, failed_attempts, locked_until FROM accounts WHERE email = ? LIMIT 1")
    .bind(email)
    .first<{ id: string; email: string; password_hash: string; failed_attempts: number; locked_until: number | null }>();
  const now = Math.floor(Date.now() / 1000);
  if (account?.locked_until && account.locked_until > now) return Response.json({ error: "Muitas tentativas. Aguarde 15 minutos e tente novamente." }, { status: 429 });

  const validPassword = await verifyPassword(password, account?.password_hash ?? DUMMY_HASH);
  if (!account || !validPassword) {
    if (account) {
      const attempts = (account.locked_until && account.locked_until <= now ? 0 : account.failed_attempts) + 1;
      const lockedUntil = attempts >= MAX_FAILED_ATTEMPTS ? now + LOCK_SECONDS : null;
      await bindings.DB.prepare("UPDATE accounts SET failed_attempts = ?, locked_until = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(attempts, lockedUntil, account.id).run();
    }
    return invalidCredentials();
  }

  const profile = await getProfileById(account.id);
  if (!profile) return Response.json({ error: "Sua conta não possui um perfil válido." }, { status: 409 });
  const session = await createSession();
  await bindings.DB.batch([
    bindings.DB.prepare("UPDATE accounts SET failed_attempts = 0, locked_until = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(account.id),
    bindings.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now),
    bindings.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").bind(session.tokenHash, account.id, session.expiresAt),
  ]);

  const response = Response.json({ profile }, { headers: { "Cache-Control": "no-store" } });
  response.headers.append("Set-Cookie", sessionCookieHeader(request, session.token));
  return response;
}

function invalidCredentials() {
  return Response.json({ error: "E-mail ou senha incorretos." }, { status: 401, headers: { "Cache-Control": "no-store" } });
}
