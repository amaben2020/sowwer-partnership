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
    <div className="flex rounded-lg bg-gray-100 p-1">
      <button
        type="button"
        onClick={() => onChange("card")}
        className={`flex-1 rounded-md px-4 py-2.5 text-sm font-medium transition-all ${
          value === "card"
            ? "bg-white text-green-700 shadow-sm"
            : "text-gray-500 hover:text-gray-700"
        }`}
      >
        Card (Auto-charge)
      </button>
      <button
        type="button"
        onClick={() => onChange("transfer")}
        className={`flex-1 rounded-md px-4 py-2.5 text-sm font-medium transition-all ${
          value === "transfer"
            ? "bg-white text-green-700 shadow-sm"
            : "text-gray-500 hover:text-gray-700"
        }`}
      >
        Bank Transfer (Monthly Link)
      </button>
    </div>
  );
}
