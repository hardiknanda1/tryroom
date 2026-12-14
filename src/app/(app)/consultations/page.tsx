import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import { PageHeader } from "@/components/ui/page-header";
import { Monogram } from "@/components/ui/monogram";
import { LocalTime } from "@/components/ui/local-time";
import { ButtonLink } from "@/components/ui/button";
import type { BookingStatus } from "@/server/db/schema";

export const metadata = { title: "Consultations" };

const STATUS: Record<BookingStatus, string> = {
  pending_payment: "Awaiting payment",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  completed: "Completed",
};

export default async function ConsultationsPage() {
  const user = await requireUser();
  const rows = db
    .select({ booking: schema.bookings, stylist: schema.stylists })
    .from(schema.bookings)
    .innerJoin(schema.stylists, eq(schema.stylists.id, schema.bookings.stylistId))
    .where(eq(schema.bookings.userId, user.id))
    .orderBy(desc(schema.bookings.startsAt))
    .all();
  const now = Date.now();
  const upcoming = rows.filter((r) => r.booking.startsAt.getTime() + r.booking.durationMin * 60_000 > now && r.booking.status !== "cancelled").reverse();
  const past = rows.filter((r) => !upcoming.includes(r));

  return (
    <>
      <PageHeader
        eyebrow="Your sessions"
        title={<>Consul<em>tations.</em></>}
        aside={<ButtonLink href="/stylists" variant="outline">Book a stylist</ButtonLink>}
      />
      <List title="Upcoming" rows={upcoming} empty="Nothing scheduled." />
      {past.length > 0 && <List title="Past & cancelled" rows={past} muted />}
    </>
  );

  function List({ title, rows, empty, muted }: { title: string; rows: typeof upcoming; empty?: string; muted?: boolean }) {
    return (
      <section className="rule pt-8 pb-12">
        <p className="label mb-4">{title}</p>
        {rows.length === 0 && <p className="py-6 text-[15px] text-muted">{empty}</p>}
        <ul>
          {rows.map(({ booking: b, stylist: s }) => (
            <li key={b.id} className="rule first:border-0">
              <Link href={`/consultations/${b.id}`} className={`group grid grid-cols-[48px_1fr_auto] items-center gap-6 py-5 ${muted ? "opacity-60 hover:opacity-100" : ""}`}>
                <Monogram name={s.name} tone={s.tone} className="aspect-square w-12 rounded-full" size="text-[18px]" />
                <span>
                  <span className="display block text-[28px] leading-tight">{s.name}</span>
                  <span className="block text-[13.5px] text-ink-2"><LocalTime ms={b.startsAt.getTime()} /> · {b.durationMin} min</span>
                </span>
                <span className={`text-[13px] ${b.status === "confirmed" ? "text-buy" : b.status === "pending_payment" ? "text-consider" : "text-muted"}`}>{STATUS[b.status]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  }
}
