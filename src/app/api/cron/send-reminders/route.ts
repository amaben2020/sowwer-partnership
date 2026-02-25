import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { donors } from "@/lib/db/schema";
import { sendCardReminder } from "@/lib/email";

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

      try {
        await sendCardReminder({
          email: donor.email,
          name: donor.name,
          amount: donor.amount,
          billingDay: donor.billingDay,
          unsubscribeToken: donor.unsubscribeToken,
        });
        const type = donor.paymentMethod === "card" ? "card_reminder" : "transfer_reminder";
        results.push({ donorId: donor.id, type, status: "sent" });
      } catch (error) {
        console.error(`Failed to send reminder to ${donor.email}:`, error);
        const type = donor.paymentMethod === "card" ? "card_reminder" : "transfer_reminder";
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
