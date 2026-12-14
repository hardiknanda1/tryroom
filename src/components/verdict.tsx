import type { Verdict } from "@/server/db/schema";

export const VERDICT_COPY: Record<Verdict, { word: string; colour: string }> = {
  buy: { word: "Buy", colour: "var(--color-buy)" },
  consider: { word: "Consider", colour: "var(--color-consider)" },
  skip: { word: "Skip", colour: "var(--color-skip)" },
};

export function VerdictMark({ verdict, status, className = "" }: { verdict: Verdict | null; status?: string; className?: string }) {
  if (!verdict) {
    const label = status === "processing" ? "Analysing" : status === "failed" ? "Failed" : "Pending";
    return (
      <span className={`inline-flex items-center gap-2 text-muted ${className}`}>
        {status === "processing" && <span className="breathe size-1.5 rounded-full bg-ink" />}
        {label}
      </span>
    );
  }
  const v = VERDICT_COPY[verdict];
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} style={{ color: v.colour }}>
      <span className="size-1.5 rounded-full" style={{ background: v.colour }} />
      {v.word}
    </span>
  );
}
