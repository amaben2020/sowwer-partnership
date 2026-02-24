import { DonationForm } from "@/components/donation-form";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <main className="w-full max-w-4xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Sowwer Partnership
          </h1>
          <p className="mt-2 text-gray-600">
            Partner with us through your generous donation
          </p>
        </div>

        <DonationForm />

        <p className="mt-6 text-center text-xs text-gray-400">
          Payments are securely processed by Paystack
        </p>
      </main>
    </div>
  );
}
