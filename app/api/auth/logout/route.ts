import { getBindings } from "../../../../db/profiles";
import { clearSessionCookieHeaders, getSessionToken, hashSessionToken, isSameOriginRequest } from "../../../../lib/auth";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "Origem da solicitação inválida." }, { status: 403 });
  const token = await getSessionToken();
  if (token) await getBindings().DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await hashSessionToken(token)).run();
  const response = Response.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  for (const cookie of clearSessionCookieHeaders(request)) response.headers.append("Set-Cookie", cookie);
  return response;
}
