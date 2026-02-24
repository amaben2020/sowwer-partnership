import { v4 as uuidv4 } from "uuid";

export function formatNaira(kobo: number): string {
  const naira = kobo / 100;
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
  }).format(naira);
}

export function nairaToKobo(naira: number): number {
  return Math.round(naira * 100);
}

export function koboToNaira(kobo: number): number {
  return kobo / 100;
}

export function generateReference(): string {
  return `sowwer_${Date.now()}_${uuidv4().slice(0, 8)}`;
}

export function ordinalDay(day: number): string {
  const suffixes = ["th", "st", "nd", "rd"];
  const mod = day % 100;
  const suffix = suffixes[(mod - 20) % 10] || suffixes[mod] || suffixes[0];
  return `${day}${suffix}`;
}
