import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { db } from "@/lib/db";
import { donors, payments } from "@/lib/db/schema";
import { donationFormSchema } from "@/lib/validations";
import { initializeTransaction } from "@/lib/paystack";
import { nairaToKobo, generateReference } from "@/lib/utils";

function getBaseUrl(request: NextRequest): string {
  const proto = request.headers.get("x-forwarded-proto") || "https";
  const host = request.headers.get("host") || "localhost:3000";
  return `${proto}://${host}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = donationFormSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const amountInKobo = nairaToKobo(data.amount);
    const reference = generateReference();
    const unsubscribeToken = uuidv4();

    // Create donor record
    const [donor] = await db
      .insert(donors)
      .values({
        name: data.name,
        email: data.email,
        phone: data.phone,
        address: data.address || null,
        amount: amountInKobo,
        paymentMethod: data.paymentMethod,
        billingDay: data.paymentMethod === "card" ? data.billingDay : null,
        unsubscribeToken,
      })
      .returning();

    // Create pending payment record
    await db.insert(payments).values({
      donorId: donor.id,
      amount: amountInKobo,
      reference,
      paymentMethod: data.paymentMethod,
    });

    // Initialize Paystack transaction
    const channels =
      data.paymentMethod === "card" ? ["card"] : ["bank_transfer"];

    const paystackResponse = await initializeTransaction({
      email: data.email,
      amount: amountInKobo,
      reference,
      callbackUrl: `${getBaseUrl(request)}/payment/verify`,
      channels,
      metadata: {
        donor_id: donor.id,
        donor_name: data.name,
        payment_method: data.paymentMethod,
      },
    });

    return NextResponse.json({
      authorizationUrl: paystackResponse.data.authorization_url,
      reference: paystackResponse.data.reference,
    });
  } catch (error) {
    console.error("Payment initialization error:", error);
    return NextResponse.json(
      { error: "Failed to initialize payment" },
      { status: 500 }
    );
  }
}
