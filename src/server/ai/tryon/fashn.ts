import "server-only";
import { toDataUri } from "../images";
import { AiError, type TryOnPoll, type TryOnProvider } from "../types";

/**
 * FASHN virtual try-on (https://fashn.ai), model `tryon-max`: keeps the
 * person's identity and pose and dresses them in the product image.
 * REST API: POST /v1/run → poll GET /v1/status/{id}. Reads FASHN_API_KEY.
 */
const BASE = process.env.FASHN_BASE_URL ?? "https://api.fashn.ai/v1";
const MODEL = process.env.FASHN_MODEL ?? "tryon-max";

const FRIENDLY: Record<string, string> = {
  ImageLoadError: "One of the photos couldn't be read. Try a different image.",
  ContentModerationError: "The try-on service declined these images. Try a different photo.",
  PoseError: "Your pose couldn't be detected. Use a clear, front-facing, full-length photo.",
  OutOfCredits: "The try-on service has run out of credits.",
  RateLimitExceeded: "The try-on service is busy. Try again in a minute.",
  ConcurrencyLimitExceeded: "Too many try-ons are running. Try again in a minute.",
  UnauthorizedAccess: "The try-on service rejected the API key.",
};

async function call(path: string, init?: RequestInit) {
  const key = process.env.FASHN_API_KEY;
  if (!key) throw new AiError("FASHN_API_KEY is not set.");
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = typeof body.error === "string" ? body.error : `HTTP ${res.status}`;
    throw new AiError(FRIENDLY[code] ?? `Try-on request failed (${code}).`);
  }
  return body;
}

export const fashnTryOn: TryOnProvider = {
  name: "fashn",

  async start({ person, garment }) {
    const body = await call("/run", {
      method: "POST",
      body: JSON.stringify({
        model_name: MODEL,
        inputs: {
          model_image: await toDataUri(person),
          product_image: await toDataUri(garment),
          aspect_ratio: "3:4",
          output_format: "jpeg",
          return_base64: true,
        },
      }),
    });
    if (!body.id) throw new AiError("The try-on service didn't return a job id.");
    return { status: "started", jobId: String(body.id) };
  },

  async poll(jobId): Promise<TryOnPoll> {
    const body = await call(`/status/${encodeURIComponent(jobId)}`);
    if (body.status === "failed") {
      const name = body.error?.name as string | undefined;
      return { status: "failed", message: (name && FRIENDLY[name]) ?? body.error?.message ?? "The try-on failed." };
    }
    if (body.status !== "completed") return { status: "processing" };
    const out = Array.isArray(body.output) ? (body.output[0] as string | undefined) : undefined;
    if (!out) return { status: "failed", message: "The try-on finished without an image." };
    if (out.startsWith("data:")) {
      const [meta, data] = out.split(",", 2);
      return { status: "complete", image: Buffer.from(data, "base64"), mimeType: meta.slice(5).split(";")[0] || "image/jpeg" };
    }
    // CDN URL output (if return_base64 is ever turned off)
    const img = await fetch(out);
    if (!img.ok) return { status: "failed", message: "Couldn't download the try-on image." };
    return { status: "complete", image: Buffer.from(await img.arrayBuffer()), mimeType: img.headers.get("content-type") ?? "image/jpeg" };
  },
};
