/** Shown wherever output comes from the sample provider rather than a model. */
export function SampleNote({ className = "" }: { className?: string }) {
  return (
    <p className={`flex items-center gap-2.5 text-[12px] text-muted ${className}`}>
      <span className="size-1.5 rounded-full bg-consider" />
      Preview output. No model is connected yet, so these results are illustrative.
    </p>
  );
}
