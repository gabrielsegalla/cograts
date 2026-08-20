import { getChatGPTUser } from "./chatgpt-auth";
import { CogRatsApp } from "./CogRatsApp";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getChatGPTUser();

  return (
    <CogRatsApp
      displayName={user?.fullName?.split(" ")[0] ?? "Marina"}
      isSignedIn={Boolean(user)}
    />
  );
}
