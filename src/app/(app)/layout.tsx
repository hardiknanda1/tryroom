import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/server/auth/session";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return <AppShell user={user}>{children}</AppShell>;
}
