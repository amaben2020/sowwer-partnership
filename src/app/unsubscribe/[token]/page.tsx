import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { donors } from "@/lib/db/schema";
import { redirect } from "next/navigation";
import Link from "next/link";

interface UnsubscribePageProps {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ confirmed?: string }>;
}

async function unsubscribeDonor(token: string) {
  "use server";

  const [donor] = await db
    .select()
    .from(donors)
    .where(eq(donors.unsubscribeToken, token))
    .limit(1);

  if (!donor) return;

  await db
    .update(donors)
    .set({ isActive: false, updatedAt: new Date() })
    .where(eq(donors.id, donor.id));

  redirect(`/unsubscribe/${token}?confirmed=true`);
}

export default async function UnsubscribePage({
  params,
  searchParams,
}: UnsubscribePageProps) {
  const { token } = await params;
  const { confirmed } = await searchParams;

  const [donor] = await db
    .select()
    .from(donors)
    .where(eq(donors.unsubscribeToken, token))
    .limit(1);

  if (!donor) {
    return (
      <UnsubscribeLayout>
        <h1 className="mb-2 text-2xl font-bold text-gray-900">
          Invalid Link
        </h1>
        <p className="text-gray-600">
          This unsubscribe link is invalid or has expired.
        </p>
      </UnsubscribeLayout>
    );
  }

  if (confirmed === "true" || !donor.isActive) {
    return (
      <UnsubscribeLayout>
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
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
        </div>
        <h1 className="mb-2 text-2xl font-bold text-gray-900">Unsubscribed</h1>
        <p className="mb-6 text-gray-600">
          You have been successfully unsubscribed. You will no longer receive
          donation reminders or be charged automatically.
        </p>
        <Link
          href="/"
          className="text-sm text-green-600 hover:text-green-700 hover:underline"
        >
          Return to homepage
        </Link>
      </UnsubscribeLayout>
    );
  }

  const unsubscribeWithToken = unsubscribeDonor.bind(null, token);

  return (
    <UnsubscribeLayout>
      <h1 className="mb-2 text-2xl font-bold text-gray-900">Unsubscribe</h1>
      <p className="mb-6 text-gray-600">
        Hi {donor.name}, are you sure you want to unsubscribe? This will stop
        all future{" "}
        {donor.paymentMethod === "card"
          ? "automatic card charges and"
          : ""}{" "}
        email reminders.
      </p>
      <form action={unsubscribeWithToken}>
        <button
          type="submit"
          className="rounded-lg bg-red-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700"
        >
          Confirm Unsubscribe
        </button>
      </form>
      <Link
        href="/"
        className="mt-4 inline-block text-sm text-gray-500 hover:text-gray-700 hover:underline"
      >
        Cancel
      </Link>
    </UnsubscribeLayout>
  );
}

function UnsubscribeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
        {children}
      </div>
    </div>
  );
}
