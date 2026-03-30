import { DonationForm } from "@/components/donation-form";

export default function Home() {
  return (
    <div className="min-h-screen bg-[var(--color-background)]">
      {/* Header */}
      <header className="border-b border-[var(--color-light-gray)] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <h1 className="font-serif text-xl font-semibold tracking-wide text-[var(--color-charcoal)]">
            Sowwer
          </h1>
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-[var(--color-warm-gray)]">
            Partnership
          </span>
        </div>
      </header>

      {/* Hero */}
      <section className="border-b border-[var(--color-light-gray)] bg-white px-6 py-16 text-center">
        <h2 className="font-serif text-3xl font-semibold tracking-tight text-[var(--color-charcoal)] sm:text-4xl">
          Become a Partner
        </h2>
        <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-[var(--color-warm-gray)]">
          Your generous monthly donation helps us continue our mission. Set up your recurring partnership below.
        </p>
      </section>

      {/* Form */}
      <main className="mx-auto max-w-5xl px-6 py-12">
        <DonationForm />
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--color-light-gray)] bg-white px-6 py-8 text-center">
        <p className="text-xs text-[var(--color-warm-gray)]">
          Payments are securely processed by Paystack
        </p>
        <p className="mt-2 font-serif text-xs text-[var(--color-warm-gray)]">
          &copy; {new Date().getFullYear()} Sowwer. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
