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
    // Card reminders: notify 3 days before billing day
    const reminderDay = ((today + 3 - 1) % 28) + 1; // 3 days from now, wrapped to 1-28

    const cardDonors = await db
      .select()
      .from(donors)
      .where(
        and(
          eq(donors.paymentMethod, "card"),
          eq(donors.isActive, true),
          eq(donors.billingDay, reminderDay)
        )
      );

    for (const donor of cardDonors) {
      if (!donor.authorizationCode || !donor.billingDay) continue;

      try {
        await sendCardReminder({
          email: donor.email,
          name: donor.name,
          amount: donor.amount,
          billingDay: donor.billingDay,
          unsubscribeToken: donor.unsubscribeToken,
        });
        results.push({ donorId: donor.id, type: "card_reminder", status: "sent" });
      } catch (error) {
        console.error(`Failed to send card reminder to ${donor.email}:`, error);
        results.push({ donorId: donor.id, type: "card_reminder", status: "failed" });
      }
    }

    return NextResponse.json({
      cardReminders: results.length,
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
