"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const path = usePathname();
  const active = href === "/" ? path === "/" : path.startsWith(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`link py-1 whitespace-nowrap transition-colors duration-300 ${active ? "text-ink" : "text-muted hover:text-ink"}`}
    >
      {children}
    </Link>
  );
}
