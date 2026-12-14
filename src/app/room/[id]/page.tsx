import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { getBooking, roomWindow } from "@/server/bookings";
import { getVideoProvider } from "@/server/video";
import { VideoRoom } from "./video-room";

export const metadata = { title: "Session" };

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const row = getBooking((await params).id, user.id);
  if (!row) notFound();
  const { booking: b, stylist: s } = row;
  if (b.status !== "confirmed" || !b.roomId) redirect(`/consultations/${b.id}`);
  const win = roomWindow(b);
  const { token, url } = await getVideoProvider().joinToken({ roomId: b.roomId, userId: user.id, displayName: user.name });

  return (
    <VideoRoom
      bookingId={b.id}
      roomUrl={url}
      token={token}
      isLive={win.isOpen}
      startsAt={b.startsAt.getTime()}
      durationMin={b.durationMin}
      me={user.name}
      stylist={{ name: s.name, tone: s.tone, title: s.title }}
    />
  );
}
