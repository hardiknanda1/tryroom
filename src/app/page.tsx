import { getCurrentUser } from "@/server/auth/session";
import { AppShell } from "@/components/app-shell";
import { Landing } from "./landing";
import { Dashboard } from "./dashboard";

export default async function Home() {
  const user = await getCurrentUser();
  if (!user) return <Landing />;
  return (
    <AppShell user={user}>
      <Dashboard user={user} />
    </AppShell>
  );
}
