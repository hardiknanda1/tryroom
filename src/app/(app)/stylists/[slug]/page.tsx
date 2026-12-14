import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import { openSlots } from "@/server/availability";
import { Monogram } from "@/components/ui/monogram";
import { money } from "@/lib/format";
import { BookingForm } from "./booking-form";

export default async function StylistPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireUser();
  const { slug } = await params;
  const s = db.select().from(schema.stylists).where(eq(schema.stylists.slug, slug)).get();
  if (!s) notFound();
  const slots = openSlots(s).map((d) => d.getTime());

  return (
    <div className="grid gap-12 pt-10 md:grid-cols-12 md:gap-16 md:pt-14">
      <aside className="md:col-span-5">
        <div className="md:sticky md:top-28">
          <Link href="/stylists" className="label link mb-6 inline-block hover:text-ink">← Stylists</Link>
          <Monogram name={s.name} tone={s.tone} className="rise aspect-[4/5] w-full" size="text-[160px]" />
          <dl className="mt-6 grid grid-cols-3 gap-6">
            {[
              ["Experience", `${s.yearsExperience} years`],
              ["Rating", `★ ${s.rating.toFixed(1)} · ${s.reviewCount}`],
              ["Languages", s.languages.join(", ")],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="label mb-1">{k}</dt>
                <dd className="text-[14px]">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </aside>

      <article className="md:col-span-7 md:pt-14">
        <p className="label rise mb-5">{s.title} · {s.city}</p>
        <h1 className="display rise-2 text-[clamp(56px,7vw,104px)]">{s.name}</h1>
        {s.philosophy && <p className="display rise-3 mt-8 max-w-[24ch] text-[32px] leading-[1.12] text-ink-2 italic">“{s.philosophy}”</p>}
        <p className="mt-8 max-w-xl text-[16px] leading-relaxed text-ink-2">{s.bio}</p>
        <p className="mt-6 text-[13.5px] text-muted">{s.specialties.join(" · ")}</p>

        <section className="rule mt-14 pt-10">
          <div className="mb-8 flex items-baseline justify-between">
            <h2 className="display text-[40px]">Book a session</h2>
            <span className="text-[14px] text-ink-2">
              {money(s.priceCents, s.currency)} · {s.sessionMinutes} min
            </span>
          </div>
          <BookingForm stylistId={s.id} slots={slots} />
        </section>
      </article>
    </div>
  );
}
