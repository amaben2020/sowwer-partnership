"use client";

import { useRef, useState } from "react";

interface CreditCardPreviewProps {
  name: string;
  amount: string;
  paymentMethod: string;
  billingDay: number | null;
}

function ordinalDay(day: number): string {
  const suffixes = ["th", "st", "nd", "rd"];
  const mod = day % 100;
  const suffix = suffixes[(mod - 20) % 10] || suffixes[mod] || suffixes[0];
  return `${day}${suffix}`;
}

export function CreditCardPreview({
  name,
  amount,
  paymentMethod,
  billingDay,
}: CreditCardPreviewProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState("");
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const card = cardRef.current;
    if (!card) return;

    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -12;
    const rotateY = ((x - centerX) / centerX) * 12;

    setTransform(
      `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.03, 1.03, 1.03)`
    );
    setGlare({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100,
      opacity: 0.15,
    });
  }

  function handleMouseLeave() {
    setTransform("perspective(800px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)");
    setGlare({ x: 50, y: 50, opacity: 0 });
  }

  const isCard = paymentMethod === "card";
  const displayName = name || "Your Name";
  const displayAmount = amount || "NGN 0.00";

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ transform, transition: "transform 0.15s ease-out" }}
      className="relative w-full max-w-[380px] cursor-default select-none overflow-hidden rounded-2xl p-6 shadow-xl"
    >
      {/* Background gradient */}
      <div
        className="absolute inset-0 transition-all duration-500"
        style={{
          background: isCard
            ? "linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)"
            : "linear-gradient(135deg, #134e4a 0%, #115e59 50%, #0f766e 100%)",
        }}
      />

      {/* Glare overlay */}
      <div
        className="pointer-events-none absolute inset-0 rounded-2xl"
        style={{
          background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,${glare.opacity}), transparent 60%)`,
          transition: "opacity 0.15s ease-out",
        }}
      />

      {/* Subtle pattern overlay */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,1) 10px, rgba(255,255,255,1) 11px)",
        }}
      />

      {/* Card content */}
      <div className="relative z-10 flex h-44 flex-col justify-between">
        {/* Top row */}
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-widest text-white/50">
              Sowwer Partnership
            </p>
            <p className="mt-0.5 text-xs text-white/40 transition-all duration-300">
              {isCard ? "Recurring Donation" : "Bank Transfer"}
            </p>
          </div>
          {isCard ? (
            <div className="flex flex-col items-end gap-1">
              {/* Chip */}
              <div className="h-7 w-10 rounded-md bg-gradient-to-br from-yellow-300/80 to-yellow-500/80 shadow-inner" />
            </div>
          ) : (
            <div className="rounded-md border border-white/20 px-2 py-1">
              <p className="text-[10px] font-medium text-white/60">ONE-TIME</p>
            </div>
          )}
        </div>

        {/* Amount */}
        <div>
          <p className="truncate text-2xl font-bold tracking-tight text-white transition-all duration-200">
            {displayAmount}
          </p>
        </div>

        {/* Bottom row */}
        <div className="flex items-end justify-between">
          <div className="min-w-0 flex-1 pr-4">
            <p className="text-[10px] uppercase tracking-wider text-white/40">
              Donor
            </p>
            <p className="truncate text-sm font-medium text-white/90 transition-all duration-200">
              {displayName}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[10px] uppercase tracking-wider text-white/40">
              {isCard ? "Billing" : "Type"}
            </p>
            <p className="text-xs font-medium text-white/70 transition-all duration-200">
              {isCard && billingDay
                ? `${ordinalDay(billingDay)} monthly`
                : isCard
                  ? "Select day"
                  : "One-time"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
