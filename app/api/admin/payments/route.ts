import { getBindings, getProfileById, listPendingPayments, requireAdminProfile } from "../../../../db/profiles";
import { getAppUser, isSameOriginRequest } from "../../../../lib/auth";

export async function GET() {
  const user = await getAppUser();
  if (!user) return Response.json({ error: "Faça login para continuar." }, { status: 401 });
  if (!await requireAdminProfile(user.userId)) return Response.json({ error: "Acesso exclusivo do administrador." }, { status: 403 });
  return Response.json({ payments: await listPendingPayments() });
}

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "Origem da solicitação inválida." }, { status: 403 });
  const user = await getAppUser();
  if (!user) return Response.json({ error: "Faça login para continuar." }, { status: 401 });
  if (!await requireAdminProfile(user.userId)) return Response.json({ error: "Acesso exclusivo do administrador." }, { status: 403 });
  const body = await request.json().catch(() => null) as { userId?: string; decision?: string } | null;
  if (!body?.userId || !new Set(["approved", "rejected"]).has(body.decision ?? "")) return Response.json({ error: "Decisão inválida." }, { status: 400 });

  const result = await getBindings().DB.prepare("UPDATE profiles SET payment_status = ?, payment_reviewed_at = CURRENT_TIMESTAMP, payment_reviewed_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND participant_mode = 'competitor' AND payment_status = 'pending'")
    .bind(body.decision, user.userId, body.userId)
    .run();
  if (!result.meta.changes) return Response.json({ error: "Pagamento não encontrado ou já revisado." }, { status: 404 });
  return Response.json({ profile: await getProfileById(body.userId) });
}
