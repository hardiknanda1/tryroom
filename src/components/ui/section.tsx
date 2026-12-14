/** Editorial two-column section: index + title on the left, content on the right, separated by a hairline. */
export function Section({
  index,
  title,
  description,
  children,
  className = "",
}: {
  index?: string;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rule grid gap-8 py-12 md:grid-cols-12 md:gap-10 md:py-16 ${className}`}>
      <div className="md:col-span-4">
        <div className="md:sticky md:top-28">
          {index && <p className="label mb-3 tabular-nums">{index}</p>}
          <h2 className="display text-[40px]">{title}</h2>
          {description && <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-muted">{description}</p>}
        </div>
      </div>
      <div className="md:col-span-8">{children}</div>
    </section>
  );
}
