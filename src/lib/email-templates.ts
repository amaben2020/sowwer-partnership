import { APP_NAME, APP_URL } from "./constants";
import { formatNaira, ordinalDay } from "./utils";

function baseLayout(content: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f4f4f5; }
    .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
    .card { background: #ffffff; border-radius: 12px; padding: 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    .header { text-align: center; margin-bottom: 24px; }
    .header h1 { color: #16a34a; font-size: 24px; margin: 0; }
    .content { color: #374151; font-size: 16px; line-height: 1.6; }
    .content p { margin: 0 0 16px; }
    .highlight { background: #f0fdf4; border-left: 4px solid #16a34a; padding: 16px; border-radius: 0 8px 8px 0; margin: 16px 0; }
    .btn { display: inline-block; background: #16a34a; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; }
    .footer { text-align: center; margin-top: 24px; color: #9ca3af; font-size: 13px; }
    .footer a { color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <div class="header">
        <h1>${APP_NAME}</h1>
      </div>
      <div class="content">
        ${content}
      </div>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} ${APP_NAME}. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;
}

export function paymentConfirmationEmail(params: {
  name: string;
  amount: number; // kobo
  paymentMethod: string;
  billingDay: number | null;
  reference: string;
  unsubscribeToken: string;
}): { subject: string; html: string } {
  const billingLine = params.billingDay
    ? params.paymentMethod === "card"
      ? `<p>Your card will be charged automatically on the <strong>${ordinalDay(params.billingDay)}</strong> of every month.</p>`
      : `<p>We'll send you a payment link on the <strong>${ordinalDay(params.billingDay)}</strong> of every month.</p>`
    : "";

  const content = `
    <p>Dear ${params.name},</p>
    <p>Thank you for your generous donation to ${APP_NAME}! Your payment has been received successfully.</p>
    <div class="highlight">
      <strong>Amount:</strong> ${formatNaira(params.amount)} / month<br>
      <strong>Method:</strong> ${params.paymentMethod === "card" ? "Card (Auto-charge)" : "Bank Transfer (Monthly Link)"}<br>
      <strong>Reference:</strong> ${params.reference}
    </div>
    ${billingLine}
    <p>God bless you for your partnership!</p>
    <p style="margin-top: 32px; font-size: 13px; color: #6b7280;">
      To stop receiving emails and cancel future donations,
      <a href="${APP_URL}/unsubscribe/${params.unsubscribeToken}">click here to unsubscribe</a>.
    </p>
  `;

  return {
    subject: `Thank you for your donation - ${APP_NAME}`,
    html: baseLayout(content),
  };
}

export function cardReminderEmail(params: {
  name: string;
  amount: number; // kobo
  billingDay: number;
  unsubscribeToken: string;
}): { subject: string; html: string } {
  const content = `
    <p>Dear ${params.name},</p>
    <p>This is a friendly reminder that your monthly donation of <strong>${formatNaira(params.amount)}</strong> is coming up on the <strong>${ordinalDay(params.billingDay)}</strong> of this month.</p>
    <p>If you need to make any changes, please contact us before your billing day.</p>
    <p>Thank you for your continued support!</p>
    <p style="margin-top: 32px; font-size: 13px; color: #6b7280;">
      To cancel future donations and stop receiving reminders,
      <a href="${APP_URL}/unsubscribe/${params.unsubscribeToken}">click here to unsubscribe</a>.
    </p>
  `;

  return {
    subject: `Upcoming donation reminder - ${APP_NAME}`,
    html: baseLayout(content),
  };
}

export function transferPaymentLinkEmail(params: {
  name: string;
  amount: number; // kobo
  paymentUrl: string;
  unsubscribeToken: string;
}): { subject: string; html: string } {
  const content = `
    <p>Dear ${params.name},</p>
    <p>It's time for your monthly donation of <strong>${formatNaira(params.amount)}</strong> to ${APP_NAME}.</p>
    <p>Please click the button below to make your payment via bank transfer:</p>
    <p style="text-align: center; margin: 24px 0;">
      <a href="${params.paymentUrl}" class="btn">Make Payment</a>
    </p>
    <p>If the button doesn't work, copy and paste this link into your browser:</p>
    <p style="font-size: 13px; word-break: break-all; color: #6b7280;">${params.paymentUrl}</p>
    <p>Thank you for your continued partnership!</p>
    <p style="margin-top: 32px; font-size: 13px; color: #6b7280;">
      To cancel future donations and stop receiving payment links,
      <a href="${APP_URL}/unsubscribe/${params.unsubscribeToken}">click here to unsubscribe</a>.
    </p>
  `;

  return {
    subject: `Your monthly donation payment link - ${APP_NAME}`,
    html: baseLayout(content),
  };
}

export function recurringPaymentSuccessEmail(params: {
  name: string;
  amount: number; // kobo
  reference: string;
  unsubscribeToken: string;
}): { subject: string; html: string } {
  const content = `
    <p>Dear ${params.name},</p>
    <p>Your monthly donation of <strong>${formatNaira(params.amount)}</strong> has been successfully processed.</p>
    <div class="highlight">
      <strong>Amount:</strong> ${formatNaira(params.amount)}<br>
      <strong>Reference:</strong> ${params.reference}
    </div>
    <p>Thank you for your continued partnership!</p>
    <p style="margin-top: 32px; font-size: 13px; color: #6b7280;">
      To cancel future donations,
      <a href="${APP_URL}/unsubscribe/${params.unsubscribeToken}">click here to unsubscribe</a>.
    </p>
  `;

  return {
    subject: `Donation received - ${APP_NAME}`,
    html: baseLayout(content),
  };
}
