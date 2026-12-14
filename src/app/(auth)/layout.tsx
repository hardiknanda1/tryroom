import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { BRAND } from "@/lib/brand";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="grid min-h-dvh md:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-ink p-12 text-paper md:flex">
        <Link href="/" className="display text-[28px]">{BRAND.name}</Link>
        <div>
          <p className="display rise text-[clamp(56px,6vw,96px)]">
            Fewer things,
            <br />
            <em className="text-paper/60">better chosen.</em>
          </p>
          <p className="rise-2 mt-8 max-w-sm text-[15px] leading-relaxed text-paper/60">
            Know what suits you, what you own, and what is worth buying next.
          </p>
        </div>
        <p className="label text-paper/40!">Est. {new Date().getFullYear()}</p>
        <div className="pointer-events-none absolute -right-40 -bottom-40 size-[520px] rounded-full bg-[radial-gradient(circle,rgba(243,239,232,0.08),transparent_65%)]" />
      </aside>
      <main className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
