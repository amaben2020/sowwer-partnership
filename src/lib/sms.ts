import { APP_NAME, APP_URL } from "./constants";
import { formatNaira, ordinalDay } from "./utils";

const TERMII_API_KEY = process.env.TERMII_API_KEY;
const TERMII_SENDER_ID = process.env.TERMII_SENDER_ID || "Sowwer";
const TERMII_BASE_URL = "https://v3.api.termii.com/api";

async function sendSms(to: string, message: string): Promise<void> {
  if (!TERMII_API_KEY) {
    console.warn("TERMII_API_KEY not set, skipping SMS to", to);
    return;
  }

  // Normalize Nigerian numbers to international format
  let phone = to.replace(/\s+/g, "");
  if (phone.startsWith("0")) {
    phone = "234" + phone.slice(1);
  } else if (phone.startsWith("+")) {
    phone = phone.slice(1);
  }

  try {
    const res = await fetch(`${TERMII_BASE_URL}/sms/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: phone,
        from: TERMII_SENDER_ID,
        sms: message,
        type: "plain",
        channel: "generic",
        api_key: TERMII_API_KEY,
      }),
    });

    if (!res.ok) {
      const data = await res.json();
      console.error("Termii SMS error:", data);
    }
  } catch (error) {
    console.error("Failed to send SMS:", error);
  }
}

function optOutLine(unsubscribeToken: string): string {
  return `\nTo opt out: ${APP_URL}/unsubscribe/${unsubscribeToken}`;
}

export async function sendPaymentConfirmationSms(params: {
  phone: string;
  name: string;
  amount: number;
  reference: string;
  unsubscribeToken: string;
}): Promise<void> {
  const message = `Hi ${params.name}, thank you for your ${formatNaira(params.amount)}/month partnership with ${APP_NAME}! Ref: ${params.reference}. God bless you!${optOutLine(params.unsubscribeToken)}`;
  await sendSms(params.phone, message);
}

export async function sendRecurringPaymentSuccessSms(params: {
  phone: string;
  name: string;
  amount: number;
  reference: string;
  unsubscribeToken: string;
}): Promise<void> {
  const message = `Hi ${params.name}, your monthly ${formatNaira(params.amount)} donation to ${APP_NAME} was successful. Ref: ${params.reference}. Thank you!${optOutLine(params.unsubscribeToken)}`;
  await sendSms(params.phone, message);
}

export async function sendCardReminderSms(params: {
  phone: string;
  name: string;
  amount: number;
  billingDay: number;
  unsubscribeToken: string;
}): Promise<void> {
  const message = `Hi ${params.name}, your ${formatNaira(params.amount)} ${APP_NAME} donation is coming up on the ${ordinalDay(params.billingDay)}. Thank you for your partnership!${optOutLine(params.unsubscribeToken)}`;
  await sendSms(params.phone, message);
}

export async function sendTransferPaymentLinkSms(params: {
  phone: string;
  name: string;
  amount: number;
  paymentUrl: string;
  unsubscribeToken: string;
}): Promise<void> {
  const message = `Hi ${params.name}, your ${formatNaira(params.amount)} ${APP_NAME} partnership payment is due. Pay here: ${params.paymentUrl}${optOutLine(params.unsubscribeToken)}`;
  await sendSms(params.phone, message);
}

export async function sendFailedChargePaymentLinkSms(params: {
  phone: string;
  name: string;
  amount: number;
  paymentUrl: string;
  unsubscribeToken: string;
}): Promise<void> {
  const message = `Hi ${params.name}, we couldn't charge your card for ${formatNaira(params.amount)}. Please pay here: ${params.paymentUrl}${optOutLine(params.unsubscribeToken)}`;
  await sendSms(params.phone, message);
}
