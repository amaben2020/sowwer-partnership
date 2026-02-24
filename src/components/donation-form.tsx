"use client";

import { useState } from "react";
import { PaymentMethodToggle } from "./payment-method-toggle";
import { BillingDayPicker } from "./billing-day-picker";
import { CreditCardPreview } from "./credit-card-preview";
import { donationFormSchema, type DonationFormData } from "@/lib/validations";

const PRESET_AMOUNTS = [1000, 2000, 5000, 10000, 20000, 50000];

function formatPresetAmount(amount: number): string {
  return new Intl.NumberFormat("en-NG").format(amount);
}

function formatNairaDisplay(amount: string): string {
  const num = Number(amount);
  if (!num || isNaN(num)) return "";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
  }).format(num);
}

export function DonationForm() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    amount: "",
    paymentMethod: "card" as "card" | "transfer",
    billingDay: null as number | null,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  function updateField(field: string, value: string | number | null) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
    setSubmitError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    setSubmitError("");

    const dataToValidate: DonationFormData = {
      ...formData,
      amount: Number(formData.amount),
    };

    const result = donationFormSchema.safeParse(dataToValidate);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const path = issue.path[0]?.toString();
        if (path && !fieldErrors[path]) {
          fieldErrors[path] = issue.message;
        }
      }
      setErrors(fieldErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/payment/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dataToValidate),
      });

      const data = await res.json();

      if (!res.ok) {
        setSubmitError(data.error || "Something went wrong");
        return;
      }

      // Redirect to Paystack checkout
      window.location.href = data.authorizationUrl;
    } catch {
      setSubmitError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-8 lg:flex-row lg:items-start lg:gap-12">
      {/* Card Preview - left side on desktop, top on mobile */}
      <div className="w-full shrink-0 lg:sticky lg:top-12 lg:w-[380px]">
        <CreditCardPreview
          name={formData.name}
          amount={formatNairaDisplay(formData.amount)}
          paymentMethod={formData.paymentMethod}
          billingDay={formData.billingDay}
        />
      </div>

      {/* Form - right side */}
      <div className="w-full max-w-lg">
        <div className="rounded-2xl bg-white p-6 shadow-lg sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Payment Method */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Payment method
              </label>
              <PaymentMethodToggle
                value={formData.paymentMethod}
                onChange={(method) => {
                  updateField("paymentMethod", method);
                  if (method === "transfer") {
                    updateField("billingDay", null);
                  }
                }}
              />
              <p className="mt-2 text-xs text-gray-500">
                {formData.paymentMethod === "card"
                  ? "Your card will be automatically charged monthly on your chosen day."
                  : "Make a one-time donation via bank transfer."}
              </p>
            </div>

            {/* Amount */}
            <div>
              <label
                htmlFor="amount"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Donation amount (NGN)
              </label>
              <div className="mb-2 flex flex-wrap gap-2">
                {PRESET_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => updateField("amount", String(preset))}
                    className={`rounded-full px-3 py-1.5 text-sm font-medium transition-all ${
                      formData.amount === String(preset)
                        ? "bg-green-600 text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-green-50 hover:text-green-700"
                    }`}
                  >
                    {formatPresetAmount(preset)}
                  </button>
                ))}
              </div>
              <input
                id="amount"
                type="number"
                placeholder="Or enter custom amount"
                value={formData.amount}
                onChange={(e) => updateField("amount", e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
              />
              {errors.amount && (
                <p className="mt-1 text-sm text-red-600">{errors.amount}</p>
              )}
            </div>

            {/* Billing Day (card only) */}
            {formData.paymentMethod === "card" && (
              <div>
                <BillingDayPicker
                  value={formData.billingDay}
                  onChange={(day) => updateField("billingDay", day)}
                />
                {errors.billingDay && (
                  <p className="mt-1 text-sm text-red-600">{errors.billingDay}</p>
                )}
              </div>
            )}

            {/* Name */}
            <div>
              <label
                htmlFor="name"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Full name
              </label>
              <input
                id="name"
                type="text"
                placeholder="John Doe"
                value={formData.name}
                onChange={(e) => updateField("name", e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">{errors.name}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                placeholder="john@example.com"
                value={formData.email}
                onChange={(e) => updateField("email", e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email}</p>
              )}
            </div>

            {/* Phone */}
            <div>
              <label
                htmlFor="phone"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Phone number
              </label>
              <input
                id="phone"
                type="tel"
                placeholder="08012345678"
                value={formData.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
              />
              {errors.phone && (
                <p className="mt-1 text-sm text-red-600">{errors.phone}</p>
              )}
            </div>

            {/* Address */}
            <div>
              <label
                htmlFor="address"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Address
              </label>
              <textarea
                id="address"
                placeholder="Your address"
                rows={2}
                value={formData.address}
                onChange={(e) => updateField("address", e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
              />
              {errors.address && (
                <p className="mt-1 text-sm text-red-600">{errors.address}</p>
              )}
            </div>

            {/* Submit Error */}
            {submitError && (
              <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {submitError}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-green-600 px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting
                ? "Processing..."
                : `Donate ${formData.amount ? `NGN ${formatPresetAmount(Number(formData.amount))}` : ""}`}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
