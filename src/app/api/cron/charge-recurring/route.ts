import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { donors, payments } from "@/lib/db/schema";
import { chargeAuthorization } from "@/lib/paystack";
import { sendRecurringPaymentSuccess } from "@/lib/email";
import { generateReference } from "@/lib/utils";

export async function GET(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = new Date().getUTCDate();
  const results: { donorId: string; status: string; error?: string }[] = [];

  try {
    // Find active card donors whose billing day is today and who have an auth code
    const eligibleDonors = await db
      .select()
      .from(donors)
      .where(
        and(
          eq(donors.paymentMethod, "card"),
          eq(donors.isActive, true),
          eq(donors.billingDay, today)
        )
      );

    for (const donor of eligibleDonors) {
      if (!donor.authorizationCode) {
        results.push({
          donorId: donor.id,
          status: "skipped",
          error: "No authorization code",
        });
        continue;
      }

      const reference = generateReference();

      try {
        // Create pending payment record first
        await db.insert(payments).values({
          donorId: donor.id,
          amount: donor.amount,
          reference,
          paymentMethod: "card",
        });

        // Charge the card
        const chargeResponse = await chargeAuthorization({
          authorizationCode: donor.authorizationCode,
          email: donor.email,
          amount: donor.amount,
          reference,
        });

        // Update payment status
        const chargeStatus =
          chargeResponse.data.status === "success" ? "success" : "failed";

        await db
          .update(payments)
          .set({
            status: chargeStatus as "success" | "failed",
            paystackReference: chargeResponse.data.reference,
            paidAt:
              chargeStatus === "success"
                ? new Date(chargeResponse.data.paid_at)
                : null,
          })
          .where(eq(payments.reference, reference));

        if (chargeStatus === "success") {
          // Send success email
          try {
            await sendRecurringPaymentSuccess({
              email: donor.email,
              name: donor.name,
              amount: donor.amount,
              reference,
              unsubscribeToken: donor.unsubscribeToken,
            });
          } catch (emailError) {
            console.error(
              `Failed to send email to ${donor.email}:`,
              emailError
            );
          }
        }

        results.push({ donorId: donor.id, status: chargeStatus });
      } catch (chargeError) {
        console.error(`Failed to charge donor ${donor.id}:`, chargeError);

        // Mark payment as failed
        await db
          .update(payments)
          .set({ status: "failed" })
          .where(eq(payments.reference, reference));

        results.push({
          donorId: donor.id,
          status: "failed",
          error:
            chargeError instanceof Error
              ? chargeError.message
              : "Unknown error",
        });
      }
    }

    return NextResponse.json({
      processed: eligibleDonors.length,
      results,
    });
  } catch (error) {
    console.error("Charge recurring cron error:", error);
    return NextResponse.json(
      { error: "Cron job failed" },
      { status: 500 }
    );
  }
}
