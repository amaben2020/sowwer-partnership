import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { donors, payments } from "@/lib/db/schema";
import { verifyTransaction } from "@/lib/paystack";
import { sendPaymentConfirmation } from "@/lib/email";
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
    // Verify with Paystack
    const verification = await verifyTransaction(reference);

    if (verification.data.status !== "success") {
      return (
        <VerifyLayout
          status="error"
          message="Payment was not successful. Please try again."
        />
      );
    }

    // Find the payment record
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

    // Update payment status
    await db
      .update(payments)
      .set({
        status: "success",
        paystackReference: verification.data.reference,
        paidAt: new Date(verification.data.paid_at),
      })
      .where(eq(payments.id, payment.id));

    // Get the donor
    const [donor] = await db
      .select()
      .from(donors)
      .where(eq(donors.id, payment.donorId))
      .limit(1);

    if (donor) {
      // Store authorization code for card payments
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

      // Send confirmation email
      try {
        await sendPaymentConfirmation({
          email: donor.email,
          name: donor.name,
          amount: payment.amount,
          paymentMethod: donor.paymentMethod,
          billingDay: donor.billingDay,
          reference: payment.reference,
          unsubscribeToken: donor.unsubscribeToken,
        });
      } catch (emailError) {
        console.error("Failed to send confirmation email:", emailError);
      }
    }

    return (
      <VerifyLayout
        status="success"
        message="Your donation has been received successfully!"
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
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md text-center">
        <div className="rounded-2xl bg-white p-8 shadow-lg">
          <div
            className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${
              status === "success" ? "bg-green-100" : "bg-red-100"
            }`}
          >
            {status === "success" ? (
              <svg
                className="h-8 w-8 text-green-600"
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
                className="h-8 w-8 text-red-600"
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

          <h1
            className={`mb-2 text-2xl font-bold ${
              status === "success" ? "text-green-700" : "text-red-700"
            }`}
          >
            {status === "success" ? "Thank You!" : "Payment Failed"}
          </h1>

          <p className="mb-4 text-gray-600">{message}</p>

          {status === "success" && amount && name && paymentMethod && (
            <div className="mb-6">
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
            className="inline-block rounded-lg bg-green-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
          >
            {status === "success" ? "Make Another Donation" : "Try Again"}
          </Link>
        </div>
      </div>
    </div>
  );
}
