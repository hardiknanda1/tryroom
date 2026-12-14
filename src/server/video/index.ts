import "server-only";
import { newId } from "@/lib/id";

/**
 * Video provider contract. The mock gives each booking a room id and the
 * client renders a local camera preview. A Daily / LiveKit / Twilio adapter
 * would return a real room URL + participant token here.
 */
export interface VideoProvider {
  readonly name: string;
  createRoom(input: { bookingId: string; startsAt: Date; durationMin: number }): Promise<{ roomId: string }>;
  joinToken(input: { roomId: string; userId: string; displayName: string }): Promise<{ token: string; url: string | null }>;
}

const mockVideo: VideoProvider = {
  name: "mock",
  async createRoom() {
    return { roomId: newId("room_") };
  },
  async joinToken() {
    return { token: "local-preview", url: null };
  },
};

const registry: Record<string, VideoProvider> = { mock: mockVideo };

export function getVideoProvider() {
  const p = registry[process.env.VIDEO_PROVIDER ?? "mock"];
  if (!p) throw new Error(`Unknown VIDEO_PROVIDER`);
  return p;
}
