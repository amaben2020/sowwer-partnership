"use client";

interface BillingDayPickerProps {
  value: number | null;
  onChange: (day: number) => void;
}

export function BillingDayPicker({ value, onChange }: BillingDayPickerProps) {
  const days = Array.from({ length: 28 }, (_, i) => i + 1);

  return (
    <div>
      <label className="mb-2 block font-serif text-sm font-medium text-[var(--color-charcoal)]">
        Monthly Billing Day
      </label>
      <p className="mb-3 text-xs text-[var(--color-warm-gray)]">
        Select the day of the month for your recurring donation
      </p>
      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => (
          <button
            key={day}
            type="button"
            onClick={() => onChange(day)}
            className={`flex h-9 w-full items-center justify-center text-sm transition-all ${
              value === day
                ? "bg-[var(--color-charcoal)] font-medium text-white"
                : "bg-[var(--color-cream)] text-[var(--color-charcoal)] hover:bg-[var(--color-light-gray)]"
            }`}
          >
            {day}
          </button>
        ))}
      </div>
    </div>
  );
}
