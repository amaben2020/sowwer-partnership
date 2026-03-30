import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { donors, payments } from "@/lib/db/schema";
import { verifyTransaction } from "@/lib/paystack";
import { sendPaymentConfirmation } from "@/lib/email";
import { sendPaymentConfirmationSms } from "@/lib/sms";
import { formatNaira } from "@/lib/utils";
import Link from "next/link";
import { CreditCardPreview } from "@/components/credit-card-preview";

interface VerifyPageProps {
  searchParams: Promise<{ reference?: string; trxref?: string }>;
}

export default async function VerifyPage({ searchParams }: VerifyPageProps) {
  const params = await searchParams;
  const reference = params.reference || params.trxref;

  if (!reference) {
    return <VerifyLayout status="error" message="No payment reference found." />;
  }

  try {
    const verification = await verifyTransaction(reference);

    if (verification.data.status !== "success") {
      return (
        <VerifyLayout
          status="error"
          message="Payment was not successful. Please try again."
        />
      );
    }

    const [payment] = await db
      .select()
      .from(payments)
      .where(eq(payments.reference, reference))
      .limit(1);

    if (!payment) {
      return (
        <VerifyLayout
          status="error"
          message="Payment record not found."
        />
      );
    }

    // Only update and notify if not already processed (webhook may have handled it)
    const alreadyProcessed = payment.status === "success";

    if (!alreadyProcessed) {
      await db
        .update(payments)
        .set({
          status: "success",
          paystackReference: verification.data.reference,
          paidAt: new Date(verification.data.paid_at),
        })
        .where(eq(payments.id, payment.id));
    }

    const [donor] = await db
      .select()
      .from(donors)
      .where(eq(donors.id, payment.donorId))
      .limit(1);

    if (donor) {
      // Always store/update auth code when available
      if (
        donor.paymentMethod === "card" &&
        verification.data.authorization?.reusable &&
        verification.data.authorization?.authorization_code
      ) {
        await db
          .update(donors)
          .set({
            authorizationCode:
              verification.data.authorization.authorization_code,
            paystackCustomerCode:
              verification.data.customer?.customer_code || null,
            updatedAt: new Date(),
          })
          .where(eq(donors.id, donor.id));
      }

      // Only send notifications if this is the first to process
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

    return (
      <VerifyLayout
        status="success"
        message="Your partnership donation has been received."
        amount={payment.amount}
        name={donor?.name}
        paymentMethod={donor?.paymentMethod}
        billingDay={donor?.billingDay ?? null}
      />
    );
  } catch (error) {
    console.error("Verification error:", error);
    return (
      <VerifyLayout
        status="error"
        message="An error occurred while verifying your payment. Please contact support if your account was debited."
      />
    );
  }
}

function VerifyLayout({
  status,
  message,
  amount,
  name,
  paymentMethod,
  billingDay,
}: {
  status: "success" | "error";
  message: string;
  amount?: number;
  name?: string;
  paymentMethod?: string;
  billingDay?: number | null;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-background)]">
      {/* Header */}
      <header className="border-b border-[var(--color-light-gray)] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <h1 className="font-serif text-xl font-semibold tracking-wide text-[var(--color-charcoal)]">
            Sowwer
          </h1>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md text-center">
          <div className="border border-[var(--color-light-gray)] bg-white p-10">
            {/* Icon */}
            <div
              className={`mx-auto mb-6 flex h-16 w-16 items-center justify-center ${
                status === "success" ? "bg-[var(--color-cream)]" : "bg-red-50"
              }`}
            >
              {status === "success" ? (
                <svg
                  className="h-7 w-7 text-[var(--color-charcoal)]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              ) : (
                <svg
                  className="h-7 w-7 text-red-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              )}
            </div>

            <h2
              className={`mb-3 font-serif text-2xl font-semibold ${
                status === "success" ? "text-[var(--color-charcoal)]" : "text-red-700"
              }`}
            >
              {status === "success" ? "Thank You" : "Payment Failed"}
            </h2>

            <p className="mb-6 text-sm leading-relaxed text-[var(--color-warm-gray)]">{message}</p>

            {status === "success" && amount && name && paymentMethod && (
              <div className="mb-8 flex justify-center">
                <CreditCardPreview
                  name={name}
                  amount={formatNaira(amount)}
                  paymentMethod={paymentMethod}
                  billingDay={billingDay ?? null}
                />
              </div>
            )}

            <Link
              href="/"
              className="inline-block bg-[var(--color-charcoal)] px-8 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-[var(--color-charcoal-light)]"
            >
              {status === "success" ? "Return Home" : "Try Again"}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
