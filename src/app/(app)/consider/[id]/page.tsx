import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/server/auth/session";
import { db, schema } from "@/server/db";
import { fileUrl } from "@/server/storage";
import { getWardrobe } from "@/server/queries";
import { recoverIfInterrupted, isRunning } from "@/server/pipelines";
import { AutoRefresh } from "@/components/auto-refresh";
import type { FitDimension } from "@/server/ai/types";
import { addConsiderationToWardrobe, deleteConsideration, rerunConsideration } from "@/server/actions/consider";
import { Plate } from "@/components/ui/plate";
import { SampleNote } from "@/components/ui/sample-note";
import { SubmitButton } from "@/components/ui/button";
import { VERDICT_COPY } from "@/components/verdict";
import { money } from "@/lib/format";

export const metadata = { title: "Analysis" };

export default async function ConsiderationPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const c = db.select().from(schema.considerations).where(and(eq(schema.considerations.id, id), eq(schema.considerations.userId, user.id))).get();
  if (!c) notFound();

  const wardrobe = new Map(getWardrobe(user.id).map((w) => [w.id, w]));
  const fit = c.fitReport;
  const purchase = c.purchaseReport;
  const verdict = c.verdict ? VERDICT_COPY[c.verdict] : null;
  const isSample = c.provider === "mock";
  if (c.status === "processing" && !isRunning(c.id) && recoverIfInterrupted("consideration", c.id, c.createdAt)) {
    c.status = "failed";
    c.errorMessage = "The analysis was interrupted. Run it again.";
  }

  return (
    <div className="grid gap-12 pt-10 md:grid-cols-12 md:gap-16 md:pt-14">
      {/* The piece */}
      <aside className="md:col-span-5">
        <div className="md:sticky md:top-28">
          <Link href="/consider" className="label link mb-6 inline-block hover:text-ink">← Considered</Link>
          <Plate src={fileUrl(c.imageKey)} aspect="aspect-[4/5]" className="rise" />
          <div className="mt-5 flex items-baseline justify-between gap-6">
            <div className="min-w-0">
              <p className="truncate text-[17px]">{c.title ?? "Untitled piece"}</p>
              <p className="truncate text-[13px] text-muted">
                {c.retailer}
                {c.url && (
                  <> · <a href={c.url} target="_blank" rel="noreferrer" className="link">View</a></>
                )}
              </p>
            </div>
            {c.priceCents != null && <p className="display text-[28px] tabular-nums">{money(c.priceCents)}</p>}
          </div>
        </div>
      </aside>

      {/* The judgement */}
      <article className="md:col-span-7">
        {c.status !== "complete" || !verdict ? (
          <Pending status={c.status} message={c.errorMessage} />
        ) : (
          <>
            <header className="pb-12">
              <p className="label rise mb-6">Verdict</p>
              <h1 className="display rise-2 text-[clamp(88px,12vw,176px)]" style={{ color: verdict.colour }}>
                {verdict.word}.
              </h1>
              <p className="display rise-3 mt-6 max-w-[22ch] text-[34px] leading-[1.1] text-ink-2">{purchase?.headline}</p>
              {isSample && <SampleNote className="mt-8" />}
            </header>

            {purchase && (
              <Block title="Why">
                <ol className="space-y-4">
                  {purchase.reasoning.map((r, i) => (
                    <li key={i} className="grid grid-cols-[28px_1fr] text-[16px] leading-relaxed">
                      <span className="label pt-1 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                      {r}
                    </li>
                  ))}
                </ol>
              </Block>
            )}

            {fit && (
              <Block title="On you" aside={<span className="display text-[44px] tabular-nums">{fit.overall}<span className="text-[20px] text-muted">/100</span></span>}>
                <div className="space-y-9">
                  <Meter label="Proportions" d={fit.proportions} />
                  <Meter label="Colour" d={fit.colour} />
                  <Meter label="Style" d={fit.style} />
                </div>
                <ul className="mt-10 space-y-2.5 text-[15px] leading-relaxed text-ink-2">
                  {fit.reasoning.map((r, i) => <li key={i}>— {r}</li>)}
                </ul>
                {fit.stylingNotes.length > 0 && (
                  <p className="mt-8 text-[14px] text-muted">
                    <span className="label mr-3">Styling</span>
                    {fit.stylingNotes.join(" ")}
                  </p>
                )}
              </Block>
            )}

            {purchase && (
              <>
                <Block title="Wears with" aside={<span className="text-[13.5px] text-muted">≈ {purchase.newOutfitCount} new outfits</span>}>
                  {purchase.pairings.length ? (
                    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
                      {purchase.pairings.map((p) => {
                        const w = wardrobe.get(p.itemId);
                        if (!w) return null;
                        return (
                          <Link key={p.itemId} href={`/wardrobe/${w.id}`} className="group">
                            <Plate src={fileUrl(w.imageKey)} className="[&_img]:group-hover:scale-[1.03]" />
                            <p className="mt-2.5 text-[13px] leading-snug text-ink-2">{p.note}</p>
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[15px] text-muted">No pairings yet. <Link href="/wardrobe" className="link text-ink">Add to your wardrobe</Link> to see them.</p>
                  )}
                </Block>

                <Block title="Already own">
                  {purchase.similar.length ? (
                    <ul className="space-y-5">
                      {purchase.similar.map((s) => {
                        const w = wardrobe.get(s.itemId);
                        if (!w) return null;
                        return (
                          <li key={s.itemId}>
                            <Link href={`/wardrobe/${w.id}`} className="group grid grid-cols-[72px_1fr_auto] items-center gap-6">
                              <Plate src={fileUrl(w.imageKey)} />
                              <span>
                                <span className="block text-[15.5px]">{w.name ?? w.category ?? "A piece you own"}</span>
                                <span className="block text-[13px] text-muted">{s.note}</span>
                              </span>
                              <span className="display text-[32px] tabular-nums">{Math.round(s.similarity * 100)}%</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-[15px] text-ink-2">Nothing close. This would be new to your wardrobe.</p>
                  )}
                </Block>

                <Block title="Adds value" aside={<span className="display text-[44px] tabular-nums">{purchase.addsValue.score}<span className="text-[20px] text-muted">/100</span></span>}>
                  <p className="text-[16px] leading-relaxed text-ink-2">{purchase.addsValue.summary}</p>
                </Block>
              </>
            )}
          </>
        )}

        <div className={`rule mt-4 flex flex-wrap items-center gap-x-8 gap-y-4 pt-8 ${c.status === "processing" ? "hidden" : ""}`}>
          <form action={addConsiderationToWardrobe}>
            <input type="hidden" name="id" value={c.id} />
            <SubmitButton variant="outline" pendingLabel="Adding">I bought it — add to wardrobe</SubmitButton>
          </form>
          <form action={rerunConsideration}>
            <input type="hidden" name="id" value={c.id} />
            <SubmitButton variant="ghost" pendingLabel="Re-running">Run again</SubmitButton>
          </form>
          <form action={deleteConsideration} className="ml-auto">
            <input type="hidden" name="id" value={c.id} />
            <button className="link text-[13px] text-muted hover:text-accent">Delete</button>
          </form>
        </div>
      </article>
    </div>
  );
}

function Block({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rule py-10">
      <div className="mb-8 flex items-baseline justify-between gap-6">
        <h2 className="display text-[36px]">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Meter({ label, d }: { label: string; d: FitDimension }) {
  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between">
        <span className="label text-ink!">{label}</span>
        <span className="text-[14px] tabular-nums text-ink-2">{d.score}</span>
      </div>
      <div className="h-px bg-line">
        <div className="h-px bg-ink" style={{ width: `${d.score}%` }} />
      </div>
      <p className="mt-3 text-[14px] leading-relaxed text-muted">{d.summary}</p>
    </div>
  );
}

function Pending({ status, message }: { status: string; message: string | null }) {
  const copy = {
    processing: {
      label: "Analysing",
      title: <>Looking closely. <em className="text-muted">This takes about a minute.</em></>,
      body: "Judging the piece against your proportions, colouring and style, then against everything in your wardrobe. You can leave this page; the result will be here when you come back.",
    },
    failed: {
      label: "Analysis failed",
      title: <>Something went wrong.</>,
      body: message ?? "The analysis didn't complete. You can run it again below.",
    },
    pending: {
      label: "Awaiting a model",
      title: <>Saved. <em className="text-muted">Not yet judged.</em></>,
      body: message ?? "This piece is stored with your profile. Its analysis will appear once a model provider is connected.",
    },
  }[status] ?? { label: status, title: <>{status}</>, body: message ?? "" };

  return (
    <div className="pt-14">
      {status === "processing" && <AutoRefresh />}
      <p className="label mb-6 flex items-center gap-3">
        <span className={`size-1.5 rounded-full ${status === "failed" ? "bg-accent" : "breathe bg-ink"}`} />
        {copy.label}
      </p>
      <h1 className="display text-[64px] leading-[1]">{copy.title}</h1>
      <p className="mt-6 max-w-md text-[16px] leading-relaxed text-ink-2">{copy.body}</p>
      {status === "processing" && (
        <div className="mt-12 max-w-md">
          <div className="h-px overflow-hidden bg-line">
            <div className="h-px w-1/3 animate-[slide_1.8s_ease-in-out_infinite] bg-ink" />
          </div>
        </div>
      )}
    </div>
  );
}
