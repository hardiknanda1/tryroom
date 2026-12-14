import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/server/auth/session";
import { db, schema } from "@/server/db";
import { fileUrl } from "@/server/storage";
import { Plate } from "@/components/ui/plate";
import { AutoRefresh } from "@/components/auto-refresh";
import { SubmitButton } from "@/components/ui/button";
import { isRunning, recoverIfInterrupted } from "@/server/pipelines";
import { retryTryOn } from "@/server/actions/tryon";

export const metadata = { title: "Try-on" };

export default async function TryOnResultPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const t = db.select().from(schema.tryOns).where(and(eq(schema.tryOns.id, id), eq(schema.tryOns.userId, user.id))).get();
  if (!t) notFound();
  if (t.status === "processing" && !isRunning(t.id)) {
    recoverIfInterrupted("tryOn", t.id, t.createdAt);
    const fresh = db.select().from(schema.tryOns).where(eq(schema.tryOns.id, t.id)).get();
    if (fresh) Object.assign(t, fresh);
  }
  const copy = {
    processing: { label: "Rendering", title: <>Dressing you. <em className="text-paper/50">This takes up to two minutes.</em></> },
    pending: { label: "Awaiting a model", title: <>Your try-on is saved. <em className="text-paper/50">It renders once a try-on model is connected.</em></> },
    failed: { label: "Render failed", title: <>Something went wrong.</> },
    complete: { label: "", title: null },
  }[t.status];

  return (
    <div className="pt-10 md:pt-14">
      <Link href="/try-on" className="label link mb-10 inline-block hover:text-ink">← Try on</Link>
      <div className="grid items-end gap-6 md:grid-cols-12">
        <figure className="md:col-span-3">
          <Plate src={fileUrl(t.personKey)} className="rise" />
          <figcaption className="label mt-3">You</figcaption>
        </figure>
        <span className="display hidden pb-16 text-center text-[48px] text-muted md:col-span-1 md:block">+</span>
        <figure className="md:col-span-2">
          <Plate src={fileUrl(t.garmentKey)} className="rise-2" />
          <figcaption className="label mt-3">The piece</figcaption>
        </figure>
        <span className="display hidden pb-16 text-center text-[48px] text-muted md:col-span-1 md:block">=</span>
        <figure className="md:col-span-5">
          {t.resultKey ? (
            <Plate src={fileUrl(t.resultKey)} aspect="aspect-[4/5]" className="rise-3" />
          ) : (
            <div className="rise-3 relative aspect-[4/5] overflow-hidden bg-ink text-paper">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fileUrl(t.personKey)} alt="" className="absolute inset-0 size-full object-cover opacity-20 blur-sm grayscale" />
              <div className="absolute inset-0 flex flex-col justify-end p-8">
                {t.status === "processing" && <AutoRefresh every={4000} />}
                <p className="label mb-4 flex items-center gap-3 text-paper/60!">
                  <span className={`size-1.5 rounded-full ${t.status === "failed" ? "bg-accent" : "breathe bg-paper"}`} />
                  {copy.label}
                </p>
                <p className="display text-[44px] leading-[1.02]">{copy.title}</p>
                {t.errorMessage && t.status !== "processing" && <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-paper/65">{t.errorMessage}</p>}
                {t.status !== "processing" && (
                  <form action={retryTryOn} className="mt-8">
                    <input type="hidden" name="id" value={t.id} />
                    <SubmitButton variant="outline" pendingLabel="Starting" className="text-paper! shadow-[inset_0_0_0_1px_rgba(243,239,232,0.6)]! hover:bg-paper! hover:text-ink!">
                      Try again
                    </SubmitButton>
                  </form>
                )}
              </div>
            </div>
          )}
          <figcaption className="label mt-3">Result</figcaption>
        </figure>
      </div>
    </div>
  );
}
