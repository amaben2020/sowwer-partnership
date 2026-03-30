"use client";

import { useState } from "react";
import { PaymentMethodToggle } from "./payment-method-toggle";
import { BillingDayPicker } from "./billing-day-picker";
import { CreditCardPreview } from "./credit-card-preview";
import { donationFormSchema, type DonationFormData } from "@/lib/validations";

function formatAmount(amount: number): string {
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

      window.location.href = data.authorizationUrl;
    } catch {
      setSubmitError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-10 lg:flex-row lg:items-start lg:gap-16">
      {/* Card Preview */}
      <div className="w-full shrink-0 lg:sticky lg:top-12 lg:w-[380px]">
        <CreditCardPreview
          name={formData.name}
          amount={formatNairaDisplay(formData.amount)}
          paymentMethod={formData.paymentMethod}
          billingDay={formData.billingDay}
        />
      </div>

      {/* Form */}
      <div className="w-full max-w-lg">
        <div className="border border-[var(--color-light-gray)] bg-white p-8 sm:p-10">
          <form onSubmit={handleSubmit} className="space-y-7">
            {/* Payment Method */}
            <div>
              <label className="mb-2.5 block font-serif text-sm font-medium text-[var(--color-charcoal)]">
                Payment Method
              </label>
              <PaymentMethodToggle
                value={formData.paymentMethod}
                onChange={(method) => updateField("paymentMethod", method)}
              />
              <p className="mt-2.5 text-xs leading-relaxed text-[var(--color-warm-gray)]">
                {formData.paymentMethod === "card"
                  ? "Your card will be automatically charged monthly on your chosen day."
                  : "We\u2019ll send you a payment link every month on your chosen day."}
              </p>
            </div>

            {/* Amount */}
            <div>
              <label
                htmlFor="amount"
                className="mb-1.5 block font-serif text-sm font-medium text-[var(--color-charcoal)]"
              >
                Monthly Amount (NGN)
              </label>
              <input
                id="amount"
                type="number"
                placeholder="Enter amount"
                value={formData.amount}
                onChange={(e) => updateField("amount", e.target.value)}
                className="w-full border border-[var(--color-light-gray)] bg-white px-4 py-3 text-[var(--color-charcoal)] placeholder-[var(--color-warm-gray)]/50 transition-colors focus:border-[var(--color-charcoal)] focus:outline-none"
              />
              {errors.amount && (
                <p className="mt-1.5 text-xs text-red-600">{errors.amount}</p>
              )}
            </div>

            {/* Billing Day */}
            <div>
              <BillingDayPicker
                value={formData.billingDay}
                onChange={(day) => updateField("billingDay", day)}
              />
              {errors.billingDay && (
                <p className="mt-1.5 text-xs text-red-600">{errors.billingDay}</p>
              )}
            </div>

            {/* Name */}
            <div>
              <label
                htmlFor="name"
                className="mb-1.5 block font-serif text-sm font-medium text-[var(--color-charcoal)]"
              >
                Full Name
              </label>
              <input
                id="name"
                type="text"
                placeholder="John Doe"
                value={formData.name}
                onChange={(e) => updateField("name", e.target.value)}
                className="w-full border border-[var(--color-light-gray)] bg-white px-4 py-3 text-[var(--color-charcoal)] placeholder-[var(--color-warm-gray)]/50 transition-colors focus:border-[var(--color-charcoal)] focus:outline-none"
              />
              {errors.name && (
                <p className="mt-1.5 text-xs text-red-600">{errors.name}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block font-serif text-sm font-medium text-[var(--color-charcoal)]"
              >
                Email Address
              </label>
              <input
                id="email"
                type="email"
                placeholder="john@example.com"
                value={formData.email}
                onChange={(e) => updateField("email", e.target.value)}
                className="w-full border border-[var(--color-light-gray)] bg-white px-4 py-3 text-[var(--color-charcoal)] placeholder-[var(--color-warm-gray)]/50 transition-colors focus:border-[var(--color-charcoal)] focus:outline-none"
              />
              {errors.email && (
                <p className="mt-1.5 text-xs text-red-600">{errors.email}</p>
              )}
            </div>

            {/* Phone */}
            <div>
              <label
                htmlFor="phone"
                className="mb-1.5 block font-serif text-sm font-medium text-[var(--color-charcoal)]"
              >
                Phone Number
              </label>
              <input
                id="phone"
                type="tel"
                placeholder="08012345678"
                value={formData.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                className="w-full border border-[var(--color-light-gray)] bg-white px-4 py-3 text-[var(--color-charcoal)] placeholder-[var(--color-warm-gray)]/50 transition-colors focus:border-[var(--color-charcoal)] focus:outline-none"
              />
              {errors.phone && (
                <p className="mt-1.5 text-xs text-red-600">{errors.phone}</p>
              )}
            </div>

            {/* Submit Error */}
            {submitError && (
              <div className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {submitError}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[var(--color-charcoal)] px-6 py-3.5 font-serif text-sm font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-[var(--color-charcoal-light)] focus:outline-none focus:ring-2 focus:ring-[var(--color-charcoal)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting
                ? "Processing..."
                : `Partner ${formData.amount ? `\u2014 NGN ${formatAmount(Number(formData.amount))}` : ""}`}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
