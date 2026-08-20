import { getBindings, getProfileById } from "../../../../db/profiles";
import { getAppUser, isSameOriginRequest } from "../../../../lib/auth";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "Origem da solicitação inválida." }, { status: 403 });
  const user = await getAppUser();
  if (!user) return Response.json({ error: "Faça login para continuar." }, { status: 401 });
  const profile = await getProfileById(user.userId);
  if (!profile || profile.participantMode !== "competitor") return Response.json({ error: "Escolha o perfil competidor primeiro." }, { status: 409 });
  if (!new Set(["awaiting_payment", "rejected"]).has(profile.paymentStatus)) return Response.json({ error: "Este pagamento já foi enviado para análise." }, { status: 409 });

  await getBindings().DB.prepare("UPDATE profiles SET payment_status = 'pending', payment_submitted_at = CURRENT_TIMESTAMP, payment_reviewed_at = NULL, payment_reviewed_by = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
    .bind(user.userId)
    .run();
  return Response.json({ profile: await getProfileById(user.userId) });
}
