import { getProfileById } from "../../../db/profiles";
import { getAppUser } from "../../../lib/auth";
import { createStaticPixPayload } from "../../../lib/pix";

const PIX_KEY = "grodriguessegalla@gmail.com";

export async function GET() {
  const user = await getAppUser();
  if (!user) return Response.json({ error: "Faça login para continuar." }, { status: 401 });
  const profile = await getProfileById(user.userId);
  if (!profile || profile.participantMode !== "competitor") return Response.json({ error: "Perfil competidor necessário." }, { status: 403 });
  return Response.json({
    payload: createStaticPixPayload({ key: PIX_KEY, amount: 50, merchantName: "COGRATS", merchantCity: "SAO PAULO" }),
    configured: true,
    amount: 50,
  });
}
