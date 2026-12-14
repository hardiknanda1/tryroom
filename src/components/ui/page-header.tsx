export function PageHeader({
  eyebrow,
  title,
  lede,
  aside,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <div className="grid gap-8 pt-14 pb-12 md:grid-cols-12 md:pt-20 md:pb-16">
      <div className="md:col-span-8">
        {eyebrow && <p className="label rise mb-6">{eyebrow}</p>}
        <h1 className="display rise-2 text-[clamp(48px,7vw,104px)]">{title}</h1>
        {lede && <p className="rise-3 mt-6 max-w-xl text-[17px] leading-relaxed text-ink-2">{lede}</p>}
      </div>
      {aside && <div className="rise-3 flex items-end md:col-span-4 md:justify-end">{aside}</div>}
    </div>
  );
}
