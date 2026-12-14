import Link from "next/link";
import { db, schema } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import { PageHeader } from "@/components/ui/page-header";
import { Monogram } from "@/components/ui/monogram";
import { Arrow } from "@/components/ui/button";
import { money } from "@/lib/format";

export const metadata = { title: "Stylists" };

export default async function StylistsPage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  await requireUser();
  const all = db.select().from(schema.stylists).all();
  const filter = (await searchParams).s;
  const specialties = [...new Set(all.flatMap((s) => s.specialties))].sort();
  const list = filter ? all.filter((s) => s.specialties.includes(filter)) : all;

  return (
    <>
      <PageHeader
        eyebrow={`${all.length} stylists`}
        title={<>A second <em>opinion.</em></>}
        lede="Private one-to-one sessions by video. Your stylist sees your profile and wardrobe before you meet, so the time is spent on decisions, not introductions."
      />

      <nav className="rule flex flex-wrap gap-x-7 gap-y-2 py-5 text-[13.5px]">
        <Link href="/stylists" className={`link ${!filter ? "text-ink" : "text-muted hover:text-ink"}`} aria-current={!filter ? "page" : undefined}>All</Link>
        {specialties.map((s) => (
          <Link key={s} href={`/stylists?s=${encodeURIComponent(s)}`} className={`link ${filter === s ? "text-ink" : "text-muted hover:text-ink"}`} aria-current={filter === s ? "page" : undefined}>
            {s}
          </Link>
        ))}
      </nav>

      <ol>
        {list.map((s, i) => (
          <li key={s.id} className="rule">
            <Link href={`/stylists/${s.slug}`} className="group grid grid-cols-[72px_1fr] items-center gap-x-6 gap-y-3 py-8 md:grid-cols-12 md:gap-10">
              <Monogram name={s.name} tone={s.tone} className="aspect-[3/4] w-[72px] md:col-span-1 md:w-full" size="text-[28px]" />
              <div className="md:col-span-5">
                <p className="label mb-2 tabular-nums">{String(i + 1).padStart(2, "0")} · {s.city}</p>
                <h2 className="display text-[44px] transition-transform duration-700 ease-out-soft group-hover:translate-x-2 md:text-[56px]">{s.name}</h2>
                <p className="mt-1 text-[14.5px] text-ink-2">{s.title}</p>
              </div>
              <p className="col-span-2 text-[13.5px] text-muted md:col-span-3">{s.specialties.join(" · ")}</p>
              <div className="col-span-2 flex items-center justify-between gap-6 md:col-span-3 md:justify-end">
                <span className="text-right">
                  <span className="block text-[16px] tabular-nums">{money(s.priceCents, s.currency)}</span>
                  <span className="block text-[12.5px] text-muted">{s.sessionMinutes} min · ★ {s.rating.toFixed(1)}</span>
                </span>
                <Arrow className="text-muted transition-all duration-500 group-hover:translate-x-1 group-hover:text-ink" />
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </>
  );
}
