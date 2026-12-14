import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { signOut } from "@/server/actions/auth";
import type { User } from "@/server/db/schema";
import { NavLink } from "./nav-link";

const NAV = [
  { href: "/wardrobe", label: "Wardrobe" },
  { href: "/consider", label: "Consider" },
  { href: "/try-on", label: "Try on" },
  { href: "/stylists", label: "Stylists" },
  { href: "/consultations", label: "Consultations" },
];

export function AppShell({ user, children }: { user: User; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-10 px-6 md:px-10">
          <Link href="/" className="display text-[26px] leading-none tracking-tight">
            {BRAND.name}
          </Link>
          <nav className="hidden flex-1 items-center gap-7 text-[13.5px] md:flex">
            {NAV.map((n) => (
              <NavLink key={n.href} href={n.href}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-6 text-[13.5px] md:ml-0">
            <NavLink href="/profile">{user.name.split(" ")[0]}</NavLink>
            <form action={signOut}>
              <button className="text-muted transition-colors hover:text-ink">Sign out</button>
            </form>
          </div>
        </div>
        <nav className="flex gap-6 overflow-x-auto px-6 pb-3 text-[13px] md:hidden">
          {NAV.map((n) => (
            <NavLink key={n.href} href={n.href}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="rule" />
      </header>
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 pb-32 md:px-10">{children}</main>
      <footer className="mx-auto flex w-full max-w-[1440px] items-baseline justify-between px-6 py-10 text-[12px] text-muted md:px-10">
        <span className="display text-lg text-ink-2">{BRAND.name}</span>
        <span>{BRAND.tagline}</span>
      </footer>
    </div>
  );
}
