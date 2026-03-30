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
    body { margin: 0; padding: 0; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background-color: #faf9f7; color: #121212; }
    .container { max-width: 560px; margin: 0 auto; padding: 48px 20px; }
    .card { background: #ffffff; border: 1px solid #e8e6e3; padding: 40px 32px; }
    .header { text-align: center; margin-bottom: 32px; padding-bottom: 24px; border-bottom: 1px solid #e8e6e3; }
    .header h1 { font-family: 'Halant', Georgia, 'Times New Roman', serif; color: #121212; font-size: 22px; margin: 0; font-weight: 600; letter-spacing: 0.05em; }
    .content { color: #2a2a2a; font-size: 15px; line-height: 1.7; }
    .content p { margin: 0 0 16px; }
    .highlight { background: #faf9f7; border-left: 3px solid #121212; padding: 16px 20px; margin: 20px 0; font-size: 14px; }
    .btn { display: inline-block; background: #121212; color: #ffffff; padding: 14px 32px; text-decoration: none; font-weight: 600; font-size: 12px; letter-spacing: 0.15em; text-transform: uppercase; }
    .footer { text-align: center; margin-top: 32px; color: #6b6b6b; font-size: 12px; line-height: 1.6; }
    .footer a { color: #6b6b6b; text-decoration: underline; }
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
      <p>&copy; ${new Date().getFullYear()} Sowwer. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;
}

export function paymentConfirmationEmail(params: {
  name: string;
  amount: number;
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
    <p>Thank you for your generous partnership with ${APP_NAME}. Your payment has been received successfully.</p>
    <div class="highlight">
      <strong>Amount:</strong> ${formatNaira(params.amount)} / month<br>
      <strong>Method:</strong> ${params.paymentMethod === "card" ? "Card (Auto-charge)" : "Bank Transfer"}<br>
      <strong>Reference:</strong> ${params.reference}
    </div>
    ${billingLine}
    <p>God bless you for your partnership.</p>
    <p style="margin-top: 32px; font-size: 12px; color: #6b6b6b;">
      To stop receiving emails and cancel future donations,
      <a href="${APP_URL}/unsubscribe/${params.unsubscribeToken}" style="color: #6b6b6b;">click here to unsubscribe</a>.
    </p>
  `;

  return {
    subject: `Thank you for your partnership \u2014 ${APP_NAME}`,
    html: baseLayout(content),
  };
}

export function cardReminderEmail(params: {
  name: string;
  amount: number;
  billingDay: number;
  unsubscribeToken: string;
}): { subject: string; html: string } {
  const content = `
    <p>Dear ${params.name},</p>
    <p>This is a friendly reminder that your monthly donation of <strong>${formatNaira(params.amount)}</strong> is coming up on the <strong>${ordinalDay(params.billingDay)}</strong> of this month.</p>
    <p>If you need to make any changes, please contact us before your billing day.</p>
    <p>Thank you for your continued partnership.</p>
    <p style="margin-top: 32px; font-size: 12px; color: #6b6b6b;">
      To cancel future donations and stop receiving reminders,
      <a href="${APP_URL}/unsubscribe/${params.unsubscribeToken}" style="color: #6b6b6b;">click here to unsubscribe</a>.
    </p>
  `;

  return {
    subject: `Upcoming donation reminder \u2014 ${APP_NAME}`,
    html: baseLayout(content),
  };
}

export function transferPaymentLinkEmail(params: {
  name: string;
  amount: number;
  paymentUrl: string;
  unsubscribeToken: string;
}): { subject: string; html: string } {
  const content = `
    <p>Dear ${params.name},</p>
    <p>Your monthly partnership donation of <strong>${formatNaira(params.amount)}</strong> to ${APP_NAME} is due.</p>
    <p>Please click below to complete your payment:</p>
    <p style="text-align: center; margin: 28px 0;">
      <a href="${params.paymentUrl}" class="btn">Make Payment</a>
    </p>
    <p style="font-size: 12px; word-break: break-all; color: #6b6b6b;">If the button doesn't work: ${params.paymentUrl}</p>
    <p>Thank you for your continued partnership.</p>
    <p style="margin-top: 32px; font-size: 12px; color: #6b6b6b;">
      To cancel future donations,
      <a href="${APP_URL}/unsubscribe/${params.unsubscribeToken}" style="color: #6b6b6b;">click here to unsubscribe</a>.
    </p>
  `;

  return {
    subject: `Your partnership payment is due \u2014 ${APP_NAME}`,
    html: baseLayout(content),
  };
}

export function failedChargePaymentLinkEmail(params: {
  name: string;
  amount: number;
  paymentUrl: string;
  unsubscribeToken: string;
}): { subject: string; html: string } {
  const content = `
    <p>Dear ${params.name},</p>
    <p>We were unable to process your monthly donation of <strong>${formatNaira(params.amount)}</strong> from your card.</p>
    <p>Please use the link below to complete your payment:</p>
    <p style="text-align: center; margin: 28px 0;">
      <a href="${params.paymentUrl}" class="btn">Complete Payment</a>
    </p>
    <p style="font-size: 12px; word-break: break-all; color: #6b6b6b;">If the button doesn't work: ${params.paymentUrl}</p>
    <p>Thank you for your continued partnership.</p>
    <p style="margin-top: 32px; font-size: 12px; color: #6b6b6b;">
      To cancel future donations,
      <a href="${APP_URL}/unsubscribe/${params.unsubscribeToken}" style="color: #6b6b6b;">click here to unsubscribe</a>.
    </p>
  `;

  return {
    subject: `Action needed: complete your donation \u2014 ${APP_NAME}`,
    html: baseLayout(content),
  };
}

export function recurringPaymentSuccessEmail(params: {
  name: string;
  amount: number;
  reference: string;
  unsubscribeToken: string;
}): { subject: string; html: string } {
  const content = `
    <p>Dear ${params.name},</p>
    <p>Your monthly partnership donation of <strong>${formatNaira(params.amount)}</strong> has been successfully processed.</p>
    <div class="highlight">
      <strong>Amount:</strong> ${formatNaira(params.amount)}<br>
      <strong>Reference:</strong> ${params.reference}
    </div>
    <p>Thank you for your continued partnership.</p>
    <p style="margin-top: 32px; font-size: 12px; color: #6b6b6b;">
      To cancel future donations,
      <a href="${APP_URL}/unsubscribe/${params.unsubscribeToken}" style="color: #6b6b6b;">click here to unsubscribe</a>.
    </p>
  `;

  return {
    subject: `Donation received \u2014 ${APP_NAME}`,
    html: baseLayout(content),
  };
}
