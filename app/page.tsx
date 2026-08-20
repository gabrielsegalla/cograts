import { getChatGPTUser } from "./chatgpt-auth";
import { OnboardingFlow } from "./OnboardingFlow";
import { getProfileById } from "../db/profiles";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getChatGPTUser();
  const profile = user ? await getProfileById(user.userId) : null;
  return <OnboardingFlow user={user ? { displayName: user.fullName ?? user.displayName, email: user.email } : null} initialProfile={profile} />;
}
