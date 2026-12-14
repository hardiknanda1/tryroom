import Link from "next/link";
import type { User } from "@/server/db/schema";
import { getConsiderations, getProfile, getUpcomingBookings, getWardrobe, profileCompleteness } from "@/server/queries";
import { fileUrl } from "@/server/storage";
import { Plate } from "@/components/ui/plate";
import { Arrow, ButtonLink } from "@/components/ui/button";
import { LocalTime } from "@/components/ui/local-time";
import { VerdictMark } from "@/components/verdict";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function Dashboard({ user }: { user: User }) {
  const profile = getProfile(user.id);
  const wardrobe = getWardrobe(user.id);
  const considered = getConsiderations(user.id).slice(0, 4);
  const upcoming = getUpcomingBookings(user.id)[0];
  const completeness = profileCompleteness(profile);
  const first = user.name.split(" ")[0];

  return (
    <>
      <div className="grid gap-10 pt-16 pb-16 md:grid-cols-12 md:pt-24">
        <div className="md:col-span-8">
          <p className="label rise mb-6">{greeting()}</p>
          <h1 className="display rise-2 text-[clamp(56px,8vw,128px)]">{first}.</h1>
        </div>
        <div className="rise-3 flex flex-col justify-end gap-4 md:col-span-4">
          <ButtonLink href="/consider">
            Consider a new piece <Arrow />
          </ButtonLink>
        </div>
      </div>

      {completeness.done < completeness.total && (
        <Link href="/profile" className="rule group grid items-baseline gap-4 py-8 md:grid-cols-12 md:gap-10">
          <span className="label md:col-span-3">Your profile</span>
          <span className="md:col-span-6">
            <span className="display block text-[34px]">
              {completeness.done} of {completeness.total} complete
            </span>
            <span className="mt-2 block text-[14px] text-muted">Still to add: {completeness.missing.slice(0, 4).join(", ")}{completeness.missing.length > 4 ? "…" : ""}</span>
            <span className="mt-5 block h-px w-full bg-line">
              <span className="block h-px bg-ink transition-all duration-1000" style={{ width: `${(completeness.done / completeness.total) * 100}%` }} />
            </span>
          </span>
          <span className="flex justify-end text-muted transition-all group-hover:text-ink md:col-span-3">
            <Arrow className="transition-transform duration-500 group-hover:translate-x-1" />
          </span>
        </Link>
      )}

      <div className="rule grid gap-4 py-8 md:grid-cols-12 md:gap-10">
        <span className="label md:col-span-3">Next consultation</span>
        {upcoming ? (
          <Link href={`/consultations/${upcoming.booking.id}`} className="group md:col-span-9 md:flex md:items-baseline md:justify-between">
            <span className="display text-[34px]">{upcoming.stylist.name}</span>
            <span className="text-[14px] text-ink-2">
              <LocalTime ms={upcoming.booking.startsAt.getTime()} />
            </span>
          </Link>
        ) : (
          <p className="text-[15px] text-muted md:col-span-9">
            Nothing booked. <Link href="/stylists" className="link text-ink">Browse stylists</Link>
          </p>
        )}
      </div>

      <div className="rule py-8">
        <div className="mb-8 flex items-baseline justify-between">
          <span className="label">Wardrobe · {wardrobe.length} {wardrobe.length === 1 ? "piece" : "pieces"}</span>
          <Link href="/wardrobe" className="link text-[13.5px]">View all</Link>
        </div>
        {wardrobe.length ? (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {wardrobe.slice(0, 8).map((w) => (
              <Link key={w.id} href={`/wardrobe/${w.id}`} className="group">
                <Plate src={fileUrl(w.imageKey)} className="[&_img]:group-hover:scale-[1.03]" />
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-[15px] text-muted">
            Your wardrobe is empty. <Link href="/wardrobe" className="link text-ink">Add the first pieces</Link>
          </p>
        )}
      </div>

      {considered.length > 0 && (
        <div className="rule py-8">
          <div className="mb-6 flex items-baseline justify-between">
            <span className="label">Recently considered</span>
            <Link href="/consider" className="link text-[13.5px]">All</Link>
          </div>
          <ul>
            {considered.map((c) => (
              <li key={c.id}>
                <Link href={`/consider/${c.id}`} className="group flex items-center gap-6 py-3">
                  <Plate src={fileUrl(c.imageKey)} className="w-12 shrink-0" />
                  <span className="flex-1 text-[16px]">{c.title ?? "Untitled piece"}</span>
                  <VerdictMark verdict={c.verdict} status={c.status} className="text-[13.5px]" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
