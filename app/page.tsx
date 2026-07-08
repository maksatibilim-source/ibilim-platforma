import { getCurrentUser } from "@/lib/auth";
import LoginScreen from "@/components/LoginScreen";
import AppShell from "@/components/AppShell";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) {
    return <LoginScreen />;
  }

  return <AppShell user={user} />;
}
