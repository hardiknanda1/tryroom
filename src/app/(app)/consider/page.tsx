import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { getConsiderations, getWardrobe } from "@/server/queries";
import { fileUrl } from "@/server/storage";
import { PageHeader } from "@/components/ui/page-header";
import { Plate } from "@/components/ui/plate";
import { VerdictMark } from "@/components/verdict";
import { LocalTime } from "@/components/ui/local-time";
import { money } from "@/lib/format";
import { ConsiderForm } from "./consider-form";
import { AutoRefresh } from "@/components/auto-refresh";

export const metadata = { title: "Consider" };

export default async function ConsiderPage() {
  const user = await requireUser();
  const history = getConsiderations(user.id);
  const wardrobeCount = getWardrobe(user.id).length;

  return (
    <>
      <PageHeader
        eyebrow="Before you buy"
        title={<>Is it <em>worth it?</em></>}
        lede="Upload a photo of something you're thinking of buying. It's judged against your body, colouring and style, then against everything you already own."
      />
      <ConsiderForm wardrobeCount={wardrobeCount} />

      {history.some((c) => c.status === "processing") && <AutoRefresh every={4000} />}
      {history.length > 0 && (
        <section className="rule mt-20 pt-10">
          <p className="label mb-6">Considered · {history.length}</p>
          <ul>
            {history.map((c) => (
              <li key={c.id} className="rule first:border-0">
                <Link href={`/consider/${c.id}`} className="group grid grid-cols-[56px_1fr_auto] items-center gap-6 py-4 md:grid-cols-[64px_1fr_160px_120px_110px]">
                  <Plate src={fileUrl(c.imageKey)} />
                  <span className="min-w-0">
                    <span className="block truncate text-[16px] transition-transform duration-500 group-hover:translate-x-1">{c.title ?? "Untitled piece"}</span>
                    <span className="block truncate text-[12.5px] text-muted md:hidden">{c.retailer}</span>
                  </span>
                  <span className="hidden truncate text-[13.5px] text-muted md:block">{c.retailer ?? "—"}</span>
                  <span className="hidden text-[13.5px] tabular-nums text-ink-2 md:block">{c.priceCents != null ? money(c.priceCents) : "—"}</span>
                  <span className="flex flex-col items-end gap-0.5 text-[13.5px]">
                    <VerdictMark verdict={c.verdict} status={c.status} />
                    <span className="hidden text-[11.5px] text-muted md:block"><LocalTime ms={c.createdAt.getTime()} format="date" /></span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
