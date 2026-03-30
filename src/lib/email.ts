import sgMail from "@sendgrid/mail";
import {
  paymentConfirmationEmail,
  cardReminderEmail,
  recurringPaymentSuccessEmail,
  transferPaymentLinkEmail,
  failedChargePaymentLinkEmail,
} from "./email-templates";

sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

const FROM = {
  email: process.env.SENDGRID_FROM_EMAIL!,
  name: process.env.SENDGRID_FROM_NAME || "Sowwer Partnership",
};

async function sendEmail(to: string, subject: string, html: string) {
  try {
    await sgMail.send({ to, from: FROM, subject, html });
  } catch (error) {
    console.error("Failed to send email:", error);
    throw error;
  }
}

export async function sendPaymentConfirmation(params: {
  email: string;
  name: string;
  amount: number;
  paymentMethod: string;
  billingDay: number | null;
  reference: string;
  unsubscribeToken: string;
}) {
  const { subject, html } = paymentConfirmationEmail(params);
  await sendEmail(params.email, subject, html);
}

export async function sendCardReminder(params: {
  email: string;
  name: string;
  amount: number;
  billingDay: number;
  unsubscribeToken: string;
}) {
  const { subject, html } = cardReminderEmail(params);
  await sendEmail(params.email, subject, html);
}

export async function sendRecurringPaymentSuccess(params: {
  email: string;
  name: string;
  amount: number;
  reference: string;
  unsubscribeToken: string;
}) {
  const { subject, html } = recurringPaymentSuccessEmail(params);
  await sendEmail(params.email, subject, html);
}

export async function sendTransferPaymentLink(params: {
  email: string;
  name: string;
  amount: number;
  paymentUrl: string;
  unsubscribeToken: string;
}) {
  const { subject, html } = transferPaymentLinkEmail(params);
  await sendEmail(params.email, subject, html);
}

export async function sendFailedChargePaymentLink(params: {
  email: string;
  name: string;
  amount: number;
  paymentUrl: string;
  unsubscribeToken: string;
}) {
  const { subject, html } = failedChargePaymentLinkEmail(params);
  await sendEmail(params.email, subject, html);
}
