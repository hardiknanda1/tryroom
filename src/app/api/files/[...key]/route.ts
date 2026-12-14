import { getCurrentUser } from "@/server/auth/session";
import { storage } from "@/server/storage";

/** Serves uploaded images. Keys are namespaced by user id, so only the owner can read them. */
export async function GET(_: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const user = await getCurrentUser();
  const key = (await params).key.join("/");
  if (!user || !key.startsWith(`${user.id}/`)) return new Response("Not found", { status: 404 });
  const file = await storage.get(key);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: { "Content-Type": file.mimeType, "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
