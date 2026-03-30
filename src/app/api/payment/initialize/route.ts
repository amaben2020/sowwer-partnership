import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { eq } from "drizzle-orm";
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

    // Check for existing donor with same email
    const [existingDonor] = await db
      .select()
      .from(donors)
      .where(eq(donors.email, data.email))
      .limit(1);

    let donorId: string;

    if (existingDonor) {
      // Update existing donor with new preferences, reactivate if inactive
      await db
        .update(donors)
        .set({
          name: data.name,
          phone: data.phone,
          amount: amountInKobo,
          paymentMethod: data.paymentMethod,
          billingDay: data.billingDay,
          isActive: true,
          updatedAt: new Date(),
        })
        .where(eq(donors.id, existingDonor.id));

      donorId = existingDonor.id;
    } else {
      // Create new donor
      const unsubscribeToken = uuidv4();
      const [donor] = await db
        .insert(donors)
        .values({
          name: data.name,
          email: data.email,
          phone: data.phone,
          address: null,
          amount: amountInKobo,
          paymentMethod: data.paymentMethod,
          billingDay: data.billingDay,
          unsubscribeToken,
        })
        .returning();

      donorId = donor.id;
    }

    // Create pending payment record
    await db.insert(payments).values({
      donorId,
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
        donor_id: donorId,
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
