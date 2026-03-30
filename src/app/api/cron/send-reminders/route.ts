import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { donors, payments } from "@/lib/db/schema";
import { sendCardReminder, sendTransferPaymentLink } from "@/lib/email";
import { sendCardReminderSms, sendTransferPaymentLinkSms } from "@/lib/sms";
import { initializeTransaction } from "@/lib/paystack";
import { generateReference } from "@/lib/utils";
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
  const results: { donorId: string; type: string; status: string }[] = [];

  try {
    // Reminders: notify 3 days before billing day for all active donors
    const reminderDay = ((today + 3 - 1) % 28) + 1; // 3 days from now, wrapped to 1-28

    const activeDonors = await db
      .select()
      .from(donors)
      .where(
        and(
          eq(donors.isActive, true),
          eq(donors.billingDay, reminderDay)
        )
      );

    for (const donor of activeDonors) {
      if (!donor.billingDay) continue;

      // Skip card donors without authorization (they haven't completed initial payment)
      if (donor.paymentMethod === "card" && !donor.authorizationCode) continue;

      let reference: string | null = null;

      try {
        if (donor.paymentMethod === "transfer") {
          // Ensure one transfer link per donor per month/cycle.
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
              type: "transfer_link_reminder",
              status: "skipped_existing_cycle_link",
            });
            continue;
          }

          reference = generateReference();

          await db.insert(payments).values({
            donorId: donor.id,
            amount: donor.amount,
            reference,
            paymentMethod: "transfer",
          });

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
              source: "reminder",
            },
          });

          await Promise.allSettled([
            sendTransferPaymentLink({
              email: donor.email,
              name: donor.name,
              amount: donor.amount,
              paymentUrl: paystackResponse.data.authorization_url,
              unsubscribeToken: donor.unsubscribeToken,
            }),
            sendTransferPaymentLinkSms({
              phone: donor.phone,
              name: donor.name,
              amount: donor.amount,
              paymentUrl: paystackResponse.data.authorization_url,
              unsubscribeToken: donor.unsubscribeToken,
            }),
          ]);

          results.push({
            donorId: donor.id,
            type: "transfer_link_reminder",
            status: "sent",
          });
        } else {
          await Promise.allSettled([
            sendCardReminder({
              email: donor.email,
              name: donor.name,
              amount: donor.amount,
              billingDay: donor.billingDay,
              unsubscribeToken: donor.unsubscribeToken,
            }),
            sendCardReminderSms({
              phone: donor.phone,
              name: donor.name,
              amount: donor.amount,
              billingDay: donor.billingDay,
              unsubscribeToken: donor.unsubscribeToken,
            }),
          ]);
          results.push({ donorId: donor.id, type: "card_reminder", status: "sent" });
        }
      } catch (error) {
        console.error(`Failed to send reminder to ${donor.email}:`, error);

        if (reference) {
          await db
            .update(payments)
            .set({ status: "failed" })
            .where(eq(payments.reference, reference));
        }

        const type =
          donor.paymentMethod === "card" ? "card_reminder" : "transfer_link_reminder";
        results.push({ donorId: donor.id, type, status: "failed" });
      }
    }

    return NextResponse.json({
      reminders: results.length,
      results,
    });
  } catch (error) {
    console.error("Send reminders cron error:", error);
    return NextResponse.json(
      { error: "Cron job failed" },
      { status: 500 }
    );
  }
}
