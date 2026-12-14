import "server-only";
import { toJpeg } from "./images";
import type { Embedder, ImageInput } from "./types";

/**
 * Image embeddings with CLIP, run locally through Transformers.js (ONNX).
 * No API key; the model (~150 MB) downloads from Hugging Face on first use
 * and is cached. Set CLIP_MODEL to swap in a fashion-tuned checkpoint.
 */
const MODEL_ID = process.env.CLIP_MODEL ?? "Xenova/clip-vit-base-patch32";

type Loaded = {
  processor: (img: unknown) => Promise<Record<string, unknown>>;
  model: (inputs: Record<string, unknown>) => Promise<{ image_embeds: { data: Float32Array } }>;
  RawImage: { fromBlob: (b: Blob) => Promise<unknown> };
};
const g = globalThis as unknown as { __clip?: Promise<Loaded> };

function load(): Promise<Loaded> {
  return (g.__clip ??= (async () => {
    const t = await import("@huggingface/transformers");
    if (process.env.MODEL_CACHE_DIR) t.env.cacheDir = process.env.MODEL_CACHE_DIR;
    const [processor, model] = await Promise.all([
      t.AutoProcessor.from_pretrained(MODEL_ID),
      t.CLIPVisionModelWithProjection.from_pretrained(MODEL_ID),
    ]);
    return { processor, model, RawImage: t.RawImage } as unknown as Loaded;
  })().catch((e) => {
    g.__clip = undefined; // allow a retry on the next call
    throw e;
  }));
}

const normalise = (v: Float32Array) => {
  let n = 0;
  for (const x of v) n += x * x;
  n = Math.sqrt(n) || 1;
  return Array.from(v, (x) => Math.round((x / n) * 1e5) / 1e5);
};

export const clipEmbedder: Embedder = {
  name: "clip",
  async embed(image: ImageInput) {
    const { processor, model, RawImage } = await load();
    const jpeg = await toJpeg(image, 512);
    const raw = await RawImage.fromBlob(new Blob([new Uint8Array(jpeg)], { type: "image/jpeg" }));
    const { image_embeds } = await model(await processor(raw));
    return normalise(image_embeds.data);
  },
};

export const noEmbedder: Embedder = { name: "none", embed: async () => null };

/** Cosine similarity of two unit vectors. */
export function cosine(a: number[], b: number[]) {
  let s = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) s += a[i] * b[i];
  return s;
}
