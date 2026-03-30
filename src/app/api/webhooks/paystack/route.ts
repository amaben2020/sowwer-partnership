import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { donors, payments } from "@/lib/db/schema";
import { verifyWebhookSignature } from "@/lib/paystack";
import { sendPaymentConfirmation } from "@/lib/email";
import { sendPaymentConfirmationSms } from "@/lib/sms";

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const signature = request.headers.get("x-paystack-signature");

    if (!signature || !verifyWebhookSignature(body, signature)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const event = JSON.parse(body);

    if (event.event === "charge.success") {
      const data = event.data;
      const reference = data.reference as string;

      // Find the payment by reference
      const [payment] = await db
        .select()
        .from(payments)
        .where(eq(payments.reference, reference))
        .limit(1);

      if (!payment) {
        // Could be a charge from authorization — check paystackReference
        const [paymentByPaystackRef] = await db
          .select()
          .from(payments)
          .where(eq(payments.paystackReference, reference))
          .limit(1);

        if (paymentByPaystackRef && paymentByPaystackRef.status !== "success") {
          await db
            .update(payments)
            .set({
              status: "success",
              paidAt: new Date(data.paid_at),
            })
            .where(eq(payments.id, paymentByPaystackRef.id));
        }

        return NextResponse.json({ received: true });
      }

      // If already processed (e.g. verify page handled it), skip notifications
      const alreadyProcessed = payment.status === "success";

      // Update payment status
      if (!alreadyProcessed) {
        await db
          .update(payments)
          .set({
            status: "success",
            paystackReference: data.reference,
            paidAt: new Date(data.paid_at),
          })
          .where(eq(payments.id, payment.id));
      }

      // Get the donor
      const [donor] = await db
        .select()
        .from(donors)
        .where(eq(donors.id, payment.donorId))
        .limit(1);

      if (donor) {
        // Always store/update authorization code when available (even if payment was already processed)
        if (
          donor.paymentMethod === "card" &&
          data.authorization?.reusable &&
          data.authorization?.authorization_code
        ) {
          await db
            .update(donors)
            .set({
              authorizationCode: data.authorization.authorization_code,
              paystackCustomerCode: data.customer?.customer_code || null,
              updatedAt: new Date(),
            })
            .where(eq(donors.id, donor.id));
        }

        // Only send notifications if this webhook is the first to process
        if (!alreadyProcessed) {
          try {
            await Promise.allSettled([
              sendPaymentConfirmation({
                email: donor.email,
                name: donor.name,
                amount: payment.amount,
                paymentMethod: donor.paymentMethod,
                billingDay: donor.billingDay,
                reference: payment.reference,
                unsubscribeToken: donor.unsubscribeToken,
              }),
              sendPaymentConfirmationSms({
                phone: donor.phone,
                name: donor.name,
                amount: payment.amount,
                reference: payment.reference,
                unsubscribeToken: donor.unsubscribeToken,
              }),
            ]);
          } catch (notifyError) {
            console.error("Failed to send confirmation:", notifyError);
          }
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
