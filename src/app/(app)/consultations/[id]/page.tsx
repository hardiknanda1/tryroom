import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { getBooking, roomWindow } from "@/server/bookings";
import { cancelBooking } from "@/server/actions/bookings";
import { Monogram } from "@/components/ui/monogram";
import { LocalTime } from "@/components/ui/local-time";
import { Arrow, ButtonLink, SubmitButton } from "@/components/ui/button";
import { money } from "@/lib/format";

export const metadata = { title: "Consultation" };

export default async function ConsultationPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const row = getBooking((await params).id, user.id);
  if (!row) notFound();
  const { booking: b, stylist: s } = row;
  const win = roomWindow(b);
  const confirmed = b.status === "confirmed";

  const headline = {
    pending_payment: "Almost booked.",
    confirmed: win.isPast ? "Session complete." : "You're booked.",
    cancelled: "Cancelled.",
    completed: "Session complete.",
  }[b.status];

  return (
    <div className="grid gap-12 pt-10 md:grid-cols-12 md:gap-16 md:pt-14">
      <div className="md:col-span-7">
        <Link href="/consultations" className="label link mb-10 inline-block hover:text-ink">← Consultations</Link>
        <h1 className="display rise text-[clamp(64px,9vw,136px)]">{headline}</h1>
        <p className="rise-2 mt-8 text-[22px] text-ink-2"><LocalTime ms={b.startsAt.getTime()} /></p>
        <p className="rise-2 text-[15px] text-muted">{b.durationMin} minutes · by video</p>

        <div className="rise-3 mt-12 flex flex-wrap items-center gap-6">
          {b.status === "pending_payment" && (
            <ButtonLink href={`/consultations/${b.id}/checkout`}>Complete payment <Arrow /></ButtonLink>
          )}
          {confirmed && !win.isPast && (
            win.isOpen ? (
              <ButtonLink href={`/room/${b.id}`}>Join the session <Arrow /></ButtonLink>
            ) : (
              <>
                <ButtonLink href={`/room/${b.id}`} variant="outline">Test your camera</ButtonLink>
                <span className="text-[13.5px] text-muted">The room opens 10 minutes before you start.</span>
              </>
            )
          )}
        </div>

        {b.brief && (
          <section className="rule mt-16 pt-8">
            <p className="label mb-4">Your brief</p>
            <p className="max-w-xl text-[16px] leading-relaxed text-ink-2">{b.brief}</p>
          </section>
        )}

        {(confirmed || b.status === "pending_payment") && !win.isPast && (
          <form action={cancelBooking} className="rule mt-16 pt-6">
            <input type="hidden" name="id" value={b.id} />
            <SubmitButton variant="ghost" pendingLabel="Cancelling" className="text-muted! hover:text-accent!">
              Cancel {confirmed ? "and refund" : "booking"}
            </SubmitButton>
          </form>
        )}
      </div>

      <aside className="md:col-span-4 md:col-start-9 md:pt-24">
        <Link href={`/stylists/${s.slug}`} className="group block">
          <Monogram name={s.name} tone={s.tone} className="aspect-[4/5] w-full" size="text-[120px]" />
          <p className="display mt-5 text-[36px] transition-transform duration-500 group-hover:translate-x-1">{s.name}</p>
          <p className="text-[14px] text-muted">{s.title} · {s.city}</p>
        </Link>
        <dl className="rule mt-8 space-y-3 pt-6 text-[14px]">
          <div className="flex justify-between"><dt className="text-muted">Fee</dt><dd className="tabular-nums">{money(b.priceCents, b.currency)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Reference</dt><dd className="font-mono text-[12px]">{b.id.slice(-10).toUpperCase()}</dd></div>
        </dl>
      </aside>
    </div>
  );
}
