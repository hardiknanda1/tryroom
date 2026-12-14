import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { getProfile, getTryOns, getWardrobe } from "@/server/queries";
import { fileUrl } from "@/server/storage";
import { PageHeader } from "@/components/ui/page-header";
import { Plate } from "@/components/ui/plate";
import { TryOnForm } from "./try-on-form";
import { AutoRefresh } from "@/components/auto-refresh";

export const metadata = { title: "Try on" };

export default async function TryOnPage() {
  const user = await requireUser();
  const profile = getProfile(user.id);
  const wardrobe = getWardrobe(user.id).map((w) => ({ id: w.id, url: fileUrl(w.imageKey), label: w.name ?? w.category ?? "Piece" }));
  const history = getTryOns(user.id);

  return (
    <>
      <PageHeader
        eyebrow="Virtual try-on"
        title={<>See it <em>on you.</em></>}
        lede="Pair a photograph of yourself with any garment. Your face and proportions are kept as they are; only the clothing changes."
      />
      <TryOnForm portraitUrl={profile?.portraitKey ? fileUrl(profile.portraitKey) : null} wardrobe={wardrobe} />

      {history.some((t) => t.status === "processing") && <AutoRefresh every={5000} />}
      {history.length > 0 && (
        <section className="rule mt-20 pt-10">
          <p className="label mb-8">Previous · {history.length}</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-4 lg:grid-cols-6">
            {history.map((t) => (
              <Link key={t.id} href={`/try-on/${t.id}`} className="group">
                <div className="relative">
                  <Plate src={fileUrl(t.resultKey ?? t.personKey)} className={`[&_img]:group-hover:scale-[1.03] ${t.resultKey ? "" : "[&_img]:opacity-45 [&_img]:grayscale"}`} />
                  <Plate src={fileUrl(t.garmentKey)} className="absolute right-2 bottom-2 w-1/3 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.4)]" />
                </div>
                <p className="mt-2.5 text-[12.5px] text-muted">{{ complete: "Rendered", failed: "Failed", processing: "Rendering…", pending: "Awaiting a model" }[t.status]}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
