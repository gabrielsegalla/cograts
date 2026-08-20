import { canUpgradeToCompetitor, getBindings, getProfileById } from "../../../../db/profiles";
import { getAppUser, isSameOriginRequest } from "../../../../lib/auth";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "Origem da solicitação inválida." }, { status: 403 });
  const user = await getAppUser();
  if (!user) return Response.json({ error: "Faça login para continuar." }, { status: 401 });
  const profile = await getProfileById(user.userId);
  if (!profile) return Response.json({ error: "Complete seu cadastro primeiro." }, { status: 404 });

  const body = await request.json().catch(() => null) as { mode?: string } | null;
  const mode = body?.mode;
  if (mode !== "competitor" && mode !== "curious") return Response.json({ error: "Escolha um perfil válido." }, { status: 400 });
  if (profile.participantMode === "competitor" && mode === "curious") return Response.json({ error: "O perfil competidor não pode voltar ao modo curioso." }, { status: 409 });
  if (mode === "competitor" && !canUpgradeToCompetitor()) return Response.json({ error: "As inscrições de competidores encerraram em 1º de setembro." }, { status: 403 });

  const paymentStatus = mode === "competitor" ? "awaiting_payment" : "not_required";
  await getBindings().DB.prepare("UPDATE profiles SET participant_mode = ?, payment_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
    .bind(mode, paymentStatus, user.userId)
    .run();
  return Response.json({ profile: await getProfileById(user.userId) });
}
