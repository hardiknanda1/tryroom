"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { initials, pad2 } from "@/lib/format";

type Props = {
  bookingId: string;
  roomUrl: string | null; // provided by a real video provider
  token: string;
  isLive: boolean;
  startsAt: number;
  durationMin: number;
  me: string;
  stylist: { name: string; tone: string; title: string };
};

/**
 * Video room shell. With the mock provider this shows a local camera preview
 * and controls; a real provider (Daily, LiveKit, Twilio…) mounts its call
 * object here using `roomUrl` + `token`.
 */
export function VideoRoom({ bookingId, isLive, startsAt, durationMin, me, stylist }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { width: 1280, height: 720 }, audio: true })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream.current = s;
        if (video.current) video.current.srcObject = s;
      })
      .catch(() => setError("Camera or microphone unavailable. Check your browser permissions."));
    return () => {
      cancelled = true;
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => stream.current?.getAudioTracks().forEach((t) => (t.enabled = mic)), [mic]);
  useEffect(() => stream.current?.getVideoTracks().forEach((t) => (t.enabled = cam)), [cam]);

  const delta = Math.round((now - startsAt) / 1000);
  const clock = delta < 0 ? `Starts in ${fmt(-delta)}` : delta < durationMin * 60 ? `${fmt(delta)} / ${durationMin}:00` : "Session time ended";

  return (
    <div className="fixed inset-0 flex flex-col bg-[#0f0e0c] text-paper">
      <header className="flex h-16 items-center justify-between px-6 md:px-10">
        <div className="flex items-baseline gap-4">
          <span className="display text-[22px]">{stylist.name}</span>
          <span className="hidden text-[12.5px] text-paper/45 sm:inline">{stylist.title}</span>
        </div>
        <span className="flex items-center gap-2.5 text-[12.5px] tabular-nums text-paper/60">
          <span className={`size-1.5 rounded-full ${isLive ? "breathe bg-[#c6553f]" : "bg-paper/30"}`} />
          {isLive ? clock : "Preview — the room isn't open yet"}
        </span>
      </header>

      <main className="relative flex-1 px-4 md:px-10">
        {/* Remote participant */}
        <div className="relative h-full overflow-hidden" style={{ background: `radial-gradient(120% 90% at 50% 40%, ${stylist.tone}55, transparent 70%)` }}>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-6">
            <div className="flex size-36 items-center justify-center rounded-full md:size-44" style={{ background: stylist.tone }}>
              <span className="display text-[64px] italic">{initials(stylist.name)}</span>
            </div>
            <p className="text-[14px] text-paper/55">{isLive ? `Waiting for ${stylist.name.split(" ")[0]} to join…` : "Check your camera and sound."}</p>
          </div>

          {/* Self view */}
          <div className="absolute right-4 bottom-4 aspect-video w-48 overflow-hidden bg-black/60 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.8)] md:right-6 md:bottom-6 md:w-72">
            <video ref={video} autoPlay playsInline muted className={`size-full -scale-x-100 object-cover transition-opacity duration-500 ${cam && !error ? "opacity-100" : "opacity-0"}`} />
            {(!cam || error) && (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="display text-[32px] text-paper/70 italic">{initials(me)}</span>
              </div>
            )}
            <span className="absolute bottom-2 left-3 text-[11px] text-paper/70">You{!mic && " · muted"}</span>
          </div>
        </div>
        {error && <p className="absolute top-4 left-1/2 -translate-x-1/2 text-[13px] text-[#e3a08f]">{error}</p>}
      </main>

      <footer className="flex h-24 items-center justify-center gap-3">
        <Control on={mic} onClick={() => setMic((v) => !v)} label={mic ? "Mute" : "Unmute"}>
          <path d="M12 4a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V7a3 3 0 0 0-3-3ZM6 11a6 6 0 0 0 12 0M12 17v3" />
          {!mic && <path d="M4 4l16 16" />}
        </Control>
        <Control on={cam} onClick={() => setCam((v) => !v)} label={cam ? "Stop video" : "Start video"}>
          <path d="M3 7h12v10H3zM15 10l6-3v10l-6-3" />
          {!cam && <path d="M3 4l18 16" />}
        </Control>
        <Link
          href={`/consultations/${bookingId}`}
          className="ml-3 rounded-full bg-[#b5442f] px-6 py-3.5 text-[13px] tracking-[0.06em] transition-colors hover:bg-[#c6553f]"
        >
          Leave
        </Link>
      </footer>
    </div>
  );
}

function Control({ on, onClick, label, children }: { on: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex size-12 items-center justify-center rounded-full transition-colors duration-300 ${on ? "bg-paper/10 hover:bg-paper/20" : "bg-paper text-ink"}`}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3">
        {children}
      </svg>
    </button>
  );
}

const fmt = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h ${pad2(m)}m` : `${m}:${pad2(s % 60)}`;
};
