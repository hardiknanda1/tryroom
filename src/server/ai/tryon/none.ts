import type { TryOnProvider } from "../types";

/** No try-on model connected: requests are saved and stay pending. */
export const noTryOn: TryOnProvider = {
  name: "none",
  async start() {
    return { status: "pending", message: "Try-on rendering needs FASHN_API_KEY. The request is saved and can be re-run once it's set." };
  },
  async poll() {
    return { status: "failed", message: "No try-on provider is configured." };
  },
};
