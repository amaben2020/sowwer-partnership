"use client";

interface PaymentMethodToggleProps {
  value: "card" | "transfer";
  onChange: (method: "card" | "transfer") => void;
}

export function PaymentMethodToggle({
  value,
  onChange,
}: PaymentMethodToggleProps) {
  return (
    <div className="flex border border-[var(--color-light-gray)]">
      <button
        type="button"
        onClick={() => onChange("card")}
        className={`flex-1 px-4 py-3 text-sm font-medium transition-all ${
          value === "card"
            ? "bg-[var(--color-charcoal)] text-white"
            : "bg-white text-[var(--color-warm-gray)] hover:text-[var(--color-charcoal)]"
        }`}
      >
        Card (Auto-charge)
      </button>
      <button
        type="button"
        onClick={() => onChange("transfer")}
        className={`flex-1 border-l border-[var(--color-light-gray)] px-4 py-3 text-sm font-medium transition-all ${
          value === "transfer"
            ? "bg-[var(--color-charcoal)] text-white"
            : "bg-white text-[var(--color-warm-gray)] hover:text-[var(--color-charcoal)]"
        }`}
      >
        Bank Transfer
      </button>
    </div>
  );
}
