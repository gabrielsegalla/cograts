import { OnboardingFlow } from "./OnboardingFlow";
import { getProfileById } from "../db/profiles";
import { getAppUser } from "../lib/auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getAppUser();
  const profile = user ? await getProfileById(user.userId) : null;
  return <OnboardingFlow initialProfile={profile} />;
}
