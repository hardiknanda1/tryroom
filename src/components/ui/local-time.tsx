"use client";
import { useEffect, useState } from "react";

const presets = {
  full: { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" },
  date: { weekday: "short", day: "numeric", month: "short" },
  day: { day: "numeric", month: "long", year: "numeric" },
  time: { hour: "2-digit", minute: "2-digit" },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

/** Renders a timestamp in the viewer's own timezone (falls back to UTC during SSR). */
export function LocalTime({ ms, format = "full" }: { ms: number; format?: keyof typeof presets }) {
  const fmt = (tz?: string) => new Intl.DateTimeFormat("en-GB", { ...presets[format], timeZone: tz }).format(new Date(ms));
  const [text, setText] = useState(() => fmt("UTC"));
  useEffect(() => setText(fmt()), [ms, format]); // eslint-disable-line react-hooks/exhaustive-deps
  return <time dateTime={new Date(ms).toISOString()} suppressHydrationWarning>{text}</time>;
}
