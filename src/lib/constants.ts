export const APP_NAME = "Sowwer Partnership";
export const PAYSTACK_BASE_URL = "https://api.paystack.co";

// Strip trailing slashes to prevent double-slash URLs (e.g. //unsubscribe)
const rawAppUrl =
  process.env.NEXT_PUBLIC_APP_URL ||
  process.env.URL || // Netlify sets this automatically
  (process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`) ||
  "http://localhost:3000";

export const APP_URL = rawAppUrl.replace(/\/+$/, "");
