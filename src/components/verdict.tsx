import type { Verdict } from "@/server/db/schema";

export const VERDICT_COPY: Record<Verdict, { word: string; colour: string }> = {
  buy: { word: "Buy", colour: "var(--color-buy)" },
  consider: { word: "Consider", colour: "var(--color-consider)" },
  skip: { word: "Skip", colour: "var(--color-skip)" },
};

export function VerdictMark({ verdict, className = "" }: { verdict: Verdict | null; className?: string }) {
  if (!verdict) return <span className={`text-muted ${className}`}>Pending</span>;
  const v = VERDICT_COPY[verdict];
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} style={{ color: v.colour }}>
      <span className="size-1.5 rounded-full" style={{ background: v.colour }} />
      {v.word}
    </span>
  );
}
