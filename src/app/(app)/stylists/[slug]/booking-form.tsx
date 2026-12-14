"use client";
import { useActionState, useMemo, useState } from "react";
import { createBooking } from "@/server/actions/bookings";
import { FormMessage, TextArea } from "@/components/ui/fields";
import { Arrow, SubmitButton } from "@/components/ui/button";

const dayKey = (ms: number) => new Date(ms).toLocaleDateString("en-CA"); // local yyyy-mm-dd

export function BookingForm({ stylistId, slots }: { stylistId: string; slots: number[] }) {
  const [state, action] = useActionState(createBooking, undefined);
  const days = useMemo(() => {
    const m = new Map<string, number[]>();
    for (const s of slots) m.set(dayKey(s), [...(m.get(dayKey(s)) ?? []), s]);
    return [...m.entries()];
  }, [slots]);
  const [day, setDay] = useState(days[0]?.[0]);
  const [time, setTime] = useState<number | null>(null);

  if (!days.length) return <p className="text-[15px] text-muted">No availability in the next two weeks.</p>;
  const times = days.find(([d]) => d === day)?.[1] ?? [];

  return (
    <form action={action} className="space-y-10">
      <input type="hidden" name="stylistId" value={stylistId} />
      <input type="hidden" name="startsAt" value={time ?? ""} />

      <div>
        <p className="label mb-4">Day</p>
        <div className="-mx-1 flex gap-1 overflow-x-auto pb-2">
          {days.map(([d, s]) => {
            const date = new Date(s[0]);
            const on = d === day;
            return (
              <button
                key={d}
                type="button"
                onClick={() => { setDay(d); setTime(null); }}
                className={`flex min-w-16 flex-col items-center px-3 py-3 transition-colors duration-300 ${on ? "bg-ink text-paper" : "text-ink-2 hover:bg-paper-2"}`}
              >
                <span className={`text-[11px] tracking-[0.12em] uppercase ${on ? "text-paper/60" : "text-muted"}`}>
                  {date.toLocaleDateString("en-GB", { weekday: "short" })}
                </span>
                <span className="display text-[30px] leading-tight">{date.getDate()}</span>
                <span className={`text-[11px] ${on ? "text-paper/60" : "text-muted"}`}>{date.toLocaleDateString("en-GB", { month: "short" })}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="label mb-4">Time <span className="normal-case tracking-normal">· shown in your timezone</span></p>
        <div className="flex flex-wrap gap-x-7 gap-y-3">
          {times.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTime(t)}
              aria-pressed={time === t}
              className={`flex items-center gap-2 text-[17px] tabular-nums transition-colors ${time === t ? "text-ink" : "text-muted hover:text-ink-2"}`}
            >
              <span className={`size-1.5 rounded-full transition-all ${time === t ? "bg-ink" : "shadow-[inset_0_0_0_1px_currentColor]"}`} />
              {new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
            </button>
          ))}
        </div>
      </div>

      <TextArea label="What would you like to work on?" name="brief" placeholder="e.g. Building a work wardrobe for a new role; I lean minimal but feel stuck in black." />

      <div className="flex items-center gap-6">
        <SubmitButton pendingLabel="Reserving" disabled={!time}>
          Continue to payment <Arrow />
        </SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
