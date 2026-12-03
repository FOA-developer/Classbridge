import "server-only";

/**
 * Payment provider abstraction. The prototype uses SimulatedProvider (no money moves).
 * A real provider (e.g. Paystack or Flutterwave) implements the same interface: `startCheckout`
 * returns a hosted payment URL, and a webhook calls `activateSubscription` after verification.
 */
export type CheckoutRequest = { accountId: string; email: string | null; planCode: string; currency: string; amount: number };
export type CheckoutResult = { status: "paid"; reference: string } | { status: "redirect"; url: string; reference: string };

export interface PaymentProvider {
  readonly name: string;
  startCheckout(req: CheckoutRequest): Promise<CheckoutResult>;
}

export class SimulatedProvider implements PaymentProvider {
  readonly name = "simulated";
  async startCheckout(): Promise<CheckoutResult> {
    return { status: "paid", reference: `SIM-${Date.now().toString(36).toUpperCase()}` };
  }
}

export function paymentProvider(): PaymentProvider {
  // Swap here when a real gateway is integrated.
  return new SimulatedProvider();
}
