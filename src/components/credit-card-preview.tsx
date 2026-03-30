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

    const rotateX = ((y - centerY) / centerY) * -10;
    const rotateY = ((x - centerX) / centerX) * 10;

    setTransform(
      `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`
    );
    setGlare({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100,
      opacity: 0.12,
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
      className="relative w-full max-w-[380px] cursor-default select-none overflow-hidden p-7"
    >
      {/* Background */}
      <div
        className="absolute inset-0 transition-all duration-500"
        style={{
          background: isCard
            ? "linear-gradient(145deg, #121212 0%, #1a1a1a 40%, #2a2a2a 100%)"
            : "linear-gradient(145deg, #2a3a2a 0%, #3a4a3a 40%, #4a5a4a 100%)",
        }}
      />

      {/* Glare */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,${glare.opacity}), transparent 60%)`,
          transition: "opacity 0.15s ease-out",
        }}
      />

      {/* Subtle line pattern */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, transparent, transparent 20px, rgba(255,255,255,1) 20px, rgba(255,255,255,1) 21px)",
        }}
      />

      {/* Content */}
      <div className="relative z-10 flex h-44 flex-col justify-between">
        {/* Top */}
        <div className="flex items-start justify-between">
          <div>
            <p
              className="text-[10px] font-medium uppercase tracking-[0.25em] text-white/40"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              Sowwer
            </p>
            <p className="mt-0.5 text-[10px] uppercase tracking-widest text-white/25">
              {isCard ? "Partnership" : "Bank Transfer"}
            </p>
          </div>
          {isCard ? (
            <div className="h-7 w-10 rounded-sm bg-gradient-to-br from-amber-200/70 to-amber-400/70" />
          ) : (
            <div className="border border-white/15 px-2 py-1">
              <p className="text-[9px] font-medium uppercase tracking-widest text-white/40">
                Monthly
              </p>
            </div>
          )}
        </div>

        {/* Amount */}
        <div>
          <p
            className="truncate text-2xl font-semibold tracking-tight text-white/95"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            {displayAmount}
          </p>
        </div>

        {/* Bottom */}
        <div className="flex items-end justify-between">
          <div className="min-w-0 flex-1 pr-4">
            <p className="text-[9px] uppercase tracking-[0.2em] text-white/30">
              Donor
            </p>
            <p className="truncate text-sm font-medium text-white/80">
              {displayName}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[9px] uppercase tracking-[0.2em] text-white/30">
              {isCard ? "Billing" : "Type"}
            </p>
            <p className="text-xs text-white/60">
              {isCard && billingDay
                ? `${ordinalDay(billingDay)} monthly`
                : isCard
                  ? "Select day"
                  : "Monthly"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
