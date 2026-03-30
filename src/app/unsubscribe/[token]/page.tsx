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
        <h2 className="mb-3 font-serif text-2xl font-semibold text-[var(--color-charcoal)]">
          Invalid Link
        </h2>
        <p className="text-sm text-[var(--color-warm-gray)]">
          This unsubscribe link is invalid or has expired.
        </p>
      </UnsubscribeLayout>
    );
  }

  if (confirmed === "true" || !donor.isActive) {
    return (
      <UnsubscribeLayout>
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center bg-[var(--color-cream)]">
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
        </div>
        <h2 className="mb-3 font-serif text-2xl font-semibold text-[var(--color-charcoal)]">
          Unsubscribed
        </h2>
        <p className="mb-8 text-sm leading-relaxed text-[var(--color-warm-gray)]">
          You have been successfully unsubscribed. You will no longer receive
          donation reminders or be charged automatically.
        </p>
        <Link
          href="/"
          className="text-xs font-medium uppercase tracking-[0.15em] text-[var(--color-charcoal)] underline underline-offset-4 hover:no-underline"
        >
          Return to homepage
        </Link>
      </UnsubscribeLayout>
    );
  }

  const unsubscribeWithToken = unsubscribeDonor.bind(null, token);

  return (
    <UnsubscribeLayout>
      <h2 className="mb-3 font-serif text-2xl font-semibold text-[var(--color-charcoal)]">
        Unsubscribe
      </h2>
      <p className="mb-8 text-sm leading-relaxed text-[var(--color-warm-gray)]">
        Hi {donor.name}, are you sure you want to unsubscribe? This will stop
        all future{" "}
        {donor.paymentMethod === "card"
          ? "automatic card charges and "
          : ""}
        email and SMS reminders.
      </p>
      <form action={unsubscribeWithToken}>
        <button
          type="submit"
          className="bg-red-700 px-8 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-red-800"
        >
          Confirm Unsubscribe
        </button>
      </form>
      <Link
        href="/"
        className="mt-5 inline-block text-xs text-[var(--color-warm-gray)] underline underline-offset-4 hover:text-[var(--color-charcoal)]"
      >
        Cancel
      </Link>
    </UnsubscribeLayout>
  );
}

function UnsubscribeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-background)]">
      <header className="border-b border-[var(--color-light-gray)] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <h1 className="font-serif text-xl font-semibold tracking-wide text-[var(--color-charcoal)]">
            Sowwer
          </h1>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md border border-[var(--color-light-gray)] bg-white p-10 text-center">
          {children}
        </div>
      </main>
    </div>
  );
}
