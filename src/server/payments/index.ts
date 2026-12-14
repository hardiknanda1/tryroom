import "server-only";
import { newId } from "@/lib/id";

/**
 * Payment provider contract. The mock provider settles instantly; a Stripe
 * adapter would create a PaymentIntent / Checkout Session in `createCheckout`
 * and confirm it from a webhook instead of `confirm`.
 */
export interface PaymentProvider {
  readonly name: string;
  readonly isTest: boolean;
  createCheckout(input: { bookingId: string; amountCents: number; currency: string; description: string }): Promise<{ ref: string }>;
  confirm(ref: string): Promise<{ status: "succeeded" | "failed" }>;
  refund(ref: string): Promise<{ status: "refunded" | "failed" }>;
}

const mockPayments: PaymentProvider = {
  name: "mock",
  isTest: true,
  async createCheckout() {
    return { ref: newId("pi_test_") };
  },
  async confirm() {
    return { status: "succeeded" };
  },
  async refund() {
    return { status: "refunded" };
  },
};

const registry: Record<string, PaymentProvider> = { mock: mockPayments };

export function getPaymentProvider() {
  const p = registry[process.env.PAYMENT_PROVIDER ?? "mock"];
  if (!p) throw new Error(`Unknown PAYMENT_PROVIDER`);
  return p;
}
