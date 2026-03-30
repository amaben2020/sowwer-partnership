import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { donors, payments } from "@/lib/db/schema";
import { chargeAuthorization, initializeTransaction } from "@/lib/paystack";
import { sendRecurringPaymentSuccess, sendFailedChargePaymentLink } from "@/lib/email";
import { sendRecurringPaymentSuccessSms, sendFailedChargePaymentLinkSms } from "@/lib/sms";
import { generateReference } from "@/lib/utils";
import { APP_URL } from "@/lib/constants";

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
        // No auth code — send a payment link instead of skipping
        try {
          const noAuthRef = generateReference();
          await db.insert(payments).values({
            donorId: donor.id,
            amount: donor.amount,
            reference: noAuthRef,
            paymentMethod: "card",
          });

          const paystackResponse = await initializeTransaction({
            email: donor.email,
            amount: donor.amount,
            reference: noAuthRef,
            callbackUrl: `${APP_URL}/payment/verify`,
            channels: ["card", "bank_transfer"],
            metadata: {
              donor_id: donor.id,
              donor_name: donor.name,
              payment_method: "card",
              recurring: true,
              source: "no_auth_code_fallback",
            },
          });

          const paymentUrl = paystackResponse.data.authorization_url;

          await Promise.allSettled([
            sendFailedChargePaymentLink({
              email: donor.email,
              name: donor.name,
              amount: donor.amount,
              paymentUrl,
              unsubscribeToken: donor.unsubscribeToken,
            }),
            sendFailedChargePaymentLinkSms({
              phone: donor.phone,
              name: donor.name,
              amount: donor.amount,
              paymentUrl,
              unsubscribeToken: donor.unsubscribeToken,
            }),
          ]);

          results.push({
            donorId: donor.id,
            status: "sent_payment_link",
            error: "No authorization code — sent payment link",
          });
        } catch (noAuthError) {
          console.error(
            `Failed to send payment link to donor ${donor.id} (no auth):`,
            noAuthError
          );
          results.push({
            donorId: donor.id,
            status: "failed",
            error: "No authorization code and failed to send payment link",
          });
        }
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
          // Send success email + SMS
          try {
            await Promise.allSettled([
              sendRecurringPaymentSuccess({
                email: donor.email,
                name: donor.name,
                amount: donor.amount,
                reference,
                unsubscribeToken: donor.unsubscribeToken,
              }),
              sendRecurringPaymentSuccessSms({
                phone: donor.phone,
                name: donor.name,
                amount: donor.amount,
                reference,
                unsubscribeToken: donor.unsubscribeToken,
              }),
            ]);
          } catch (notifyError) {
            console.error(
              `Failed to notify ${donor.email}:`,
              notifyError
            );
          }
        } else {
          // Charge failed — send payment link via email + SMS
          try {
            const fallbackRef = generateReference();
            await db.insert(payments).values({
              donorId: donor.id,
              amount: donor.amount,
              reference: fallbackRef,
              paymentMethod: "card",
            });

            const paystackResponse = await initializeTransaction({
              email: donor.email,
              amount: donor.amount,
              reference: fallbackRef,
              callbackUrl: `${APP_URL}/payment/verify`,
              channels: ["card", "bank_transfer"],
              metadata: {
                donor_id: donor.id,
                donor_name: donor.name,
                payment_method: "card",
                recurring: true,
                source: "failed_charge_fallback",
              },
            });

            const paymentUrl = paystackResponse.data.authorization_url;

            await Promise.allSettled([
              sendFailedChargePaymentLink({
                email: donor.email,
                name: donor.name,
                amount: donor.amount,
                paymentUrl,
                unsubscribeToken: donor.unsubscribeToken,
              }),
              sendFailedChargePaymentLinkSms({
                phone: donor.phone,
                name: donor.name,
                amount: donor.amount,
                paymentUrl,
                unsubscribeToken: donor.unsubscribeToken,
              }),
            ]);
          } catch (fallbackError) {
            console.error(
              `Failed to send fallback payment link to ${donor.email}:`,
              fallbackError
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

        // Attempt to send fallback payment link
        try {
          const fallbackRef = generateReference();
          await db.insert(payments).values({
            donorId: donor.id,
            amount: donor.amount,
            reference: fallbackRef,
            paymentMethod: "card",
          });

          const paystackResponse = await initializeTransaction({
            email: donor.email,
            amount: donor.amount,
            reference: fallbackRef,
            callbackUrl: `${APP_URL}/payment/verify`,
            channels: ["card", "bank_transfer"],
            metadata: {
              donor_id: donor.id,
              donor_name: donor.name,
              payment_method: "card",
              recurring: true,
              source: "failed_charge_fallback",
            },
          });

          const paymentUrl = paystackResponse.data.authorization_url;

          await Promise.allSettled([
            sendFailedChargePaymentLink({
              email: donor.email,
              name: donor.name,
              amount: donor.amount,
              paymentUrl,
              unsubscribeToken: donor.unsubscribeToken,
            }),
            sendFailedChargePaymentLinkSms({
              phone: donor.phone,
              name: donor.name,
              amount: donor.amount,
              paymentUrl,
              unsubscribeToken: donor.unsubscribeToken,
            }),
          ]);
        } catch (fallbackError) {
          console.error(
            `Failed to send fallback payment link to ${donor.email}:`,
            fallbackError
          );
        }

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
