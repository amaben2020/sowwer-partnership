import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { donors, payments } from "@/lib/db/schema";
import { initializeTransaction } from "@/lib/paystack";
import { generateReference } from "@/lib/utils";
import { sendTransferPaymentLink } from "@/lib/email";
import { sendTransferPaymentLinkSms } from "@/lib/sms";
import { APP_URL } from "@/lib/constants";

function getCurrentUtcCycleRange() {
  const now = new Date();
  const cycleStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0)
  );
  const cycleEnd = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0, 0)
  );
  return { cycleStart, cycleEnd };
}

export async function GET(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = new Date().getUTCDate();
  const results: { donorId: string; status: string; error?: string }[] = [];

  try {
    // Find active bank transfer donors whose billing day is today
    const transferDonors = await db
      .select()
      .from(donors)
      .where(
        and(
          eq(donors.paymentMethod, "transfer"),
          eq(donors.isActive, true),
          eq(donors.billingDay, today)
        )
      );

    for (const donor of transferDonors) {
      // Skip if a transfer link/payment already exists for this donor this month.
      const { cycleStart, cycleEnd } = getCurrentUtcCycleRange();
      const donorCyclePayments = await db
        .select()
        .from(payments)
        .where(and(eq(payments.donorId, donor.id), eq(payments.paymentMethod, "transfer")));

      const hasCycleTransferPayment = donorCyclePayments.some((payment) => {
        if (!payment.createdAt) return false;
        const createdAt = new Date(payment.createdAt);
        const inCurrentCycle = createdAt >= cycleStart && createdAt < cycleEnd;
        const activeStatus = payment.status === "pending" || payment.status === "success";
        return inCurrentCycle && activeStatus;
      });

      if (hasCycleTransferPayment) {
        results.push({
          donorId: donor.id,
          status: "skipped_existing_cycle_link",
        });
        continue;
      }

      const reference = generateReference();

      try {
        // Create pending payment record
        await db.insert(payments).values({
          donorId: donor.id,
          amount: donor.amount,
          reference,
          paymentMethod: "transfer",
        });

        // Initialize a new Paystack transaction for bank transfer
        const paystackResponse = await initializeTransaction({
          email: donor.email,
          amount: donor.amount,
          reference,
          callbackUrl: `${APP_URL}/payment/verify`,
          channels: ["bank_transfer"],
          metadata: {
            donor_id: donor.id,
            donor_name: donor.name,
            payment_method: "transfer",
            recurring: true,
          },
        });

        const paymentUrl = paystackResponse.data.authorization_url;

        // Send the payment link via email + SMS
        await Promise.allSettled([
          sendTransferPaymentLink({
            email: donor.email,
            name: donor.name,
            amount: donor.amount,
            paymentUrl,
            unsubscribeToken: donor.unsubscribeToken,
          }),
          sendTransferPaymentLinkSms({
            phone: donor.phone,
            name: donor.name,
            amount: donor.amount,
            paymentUrl,
            unsubscribeToken: donor.unsubscribeToken,
          }),
        ]);

        results.push({ donorId: donor.id, status: "sent" });
      } catch (error) {
        console.error(
          `Failed to send payment link to ${donor.email}:`,
          error
        );

        // Mark payment as failed if it was created
        await db
          .update(payments)
          .set({ status: "failed" })
          .where(eq(payments.reference, reference));

        results.push({
          donorId: donor.id,
          status: "failed",
          error:
            error instanceof Error ? error.message : "Unknown error",
        });
      }
    }

    return NextResponse.json({
      processed: transferDonors.length,
      results,
    });
  } catch (error) {
    console.error("Send transfer links cron error:", error);
    return NextResponse.json(
      { error: "Cron job failed" },
      { status: 500 }
    );
  }
}
