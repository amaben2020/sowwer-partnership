"use client";

interface BillingDayPickerProps {
  value: number | null;
  onChange: (day: number) => void;
}

export function BillingDayPicker({ value, onChange }: BillingDayPickerProps) {
  const days = Array.from({ length: 28 }, (_, i) => i + 1);

  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-gray-700">
        Monthly billing day
      </label>
      <p className="mb-3 text-xs text-gray-500">
        Your card will be charged on this day every month
      </p>
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((day) => (
          <button
            key={day}
            type="button"
            onClick={() => onChange(day)}
            className={`flex h-9 w-full items-center justify-center rounded-md text-sm font-medium transition-all ${
              value === day
                ? "bg-green-600 text-white shadow-sm"
                : "bg-gray-50 text-gray-700 hover:bg-green-50 hover:text-green-700"
            }`}
          >
            {day}
          </button>
        ))}
      </div>
    </div>
  );
}
