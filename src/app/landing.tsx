import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { Arrow, ButtonLink } from "@/components/ui/button";

const CHAPTERS = [
  ["Profile", "Your measurements, proportions, colouring and taste, recorded once and used everywhere."],
  ["Fit analysis", "Photograph a piece before you buy it. See how it works with your body, colouring and style."],
  ["Wardrobe", "Everything you own, catalogued by type, colour, pattern and style."],
  ["Purchase intelligence", "What it pairs with, what it duplicates, and whether it earns its place. Buy, consider or skip."],
  ["Try-on", "See the piece on you, with your face and proportions kept as they are."],
  ["Stylists", "Book a private session with a stylist, pay, and meet them by video."],
];

export function Landing() {
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-6 md:px-10">
        <span className="display text-[28px]">{BRAND.name}</span>
        <nav className="flex items-center gap-8 text-[13.5px]">
          <Link href="/sign-in" className="link text-ink-2 hover:text-ink">Sign in</Link>
          <ButtonLink href="/sign-up" className="px-5! py-2.5!">Begin</ButtonLink>
        </nav>
      </header>

      <section className="mx-auto max-w-[1440px] px-6 pt-16 pb-28 md:px-10 md:pt-28">
        <p className="label rise mb-10">A personal wardrobe practice</p>
        <h1 className="display rise-2 max-w-[14ch] text-[clamp(64px,11vw,184px)]">
          Dress the body <em className="text-muted">you have.</em>
        </h1>
        <div className="rise-3 mt-14 grid gap-10 md:grid-cols-12">
          <p className="max-w-md text-[18px] leading-relaxed text-ink-2 md:col-span-5 md:col-start-8">
            {BRAND.name} learns your proportions and colouring, keeps a record of what you own, and tells you plainly
            whether the next thing is worth buying.
          </p>
          <div className="md:col-span-5 md:col-start-8">
            <ButtonLink href="/sign-up">
              Create your profile <Arrow />
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-6 md:px-10">
        <ol>
          {CHAPTERS.map(([title, body], i) => (
            <li key={title} className="rule group grid items-baseline gap-4 py-9 md:grid-cols-12 md:gap-10">
              <span className="label tabular-nums md:col-span-1">{String(i + 1).padStart(2, "0")}</span>
              <h2 className="display text-[44px] transition-transform duration-700 ease-out-soft group-hover:translate-x-2 md:col-span-5 md:text-[64px]">
                {title}
              </h2>
              <p className="max-w-md text-[15.5px] leading-relaxed text-ink-2 md:col-span-5 md:col-start-8">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-[1440px] px-6 py-36 text-center md:px-10">
        <p className="display mx-auto max-w-[16ch] text-[clamp(44px,6vw,88px)]">
          Buy less. <em className="text-muted">Choose well.</em> Wear it all.
        </p>
        <div className="mt-12">
          <ButtonLink href="/sign-up" variant="outline">
            Begin <Arrow />
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
