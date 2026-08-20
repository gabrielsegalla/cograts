import { getChatGPTUser } from "../../chatgpt-auth";
import { getBindings, getProfileById } from "../../../db/profiles";

const DEMO_PAYLOAD = "PIX-DEMONSTRACAO-COGRATS-RS-50-CONFIGURAR-CHAVE";

export async function GET() {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Faça login para continuar." }, { status: 401 });
  const profile = await getProfileById(user.userId);
  if (!profile || profile.participantMode !== "competitor") return Response.json({ error: "Perfil competidor necessário." }, { status: 403 });
  const configuredPayload = getBindings().PIX_COPY_PASTE?.trim();
  return Response.json({ payload: configuredPayload || DEMO_PAYLOAD, configured: Boolean(configuredPayload), amount: 50 });
}
