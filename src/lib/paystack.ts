import crypto from "crypto";
import { PAYSTACK_BASE_URL } from "./constants";

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY!;

async function paystackFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${PAYSTACK_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${PAYSTACK_SECRET}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Paystack API error");
  }
  return data;
}

export interface InitializeTransactionParams {
  email: string;
  amount: number; // in kobo
  reference: string;
  callbackUrl: string;
  channels?: string[];
  metadata?: Record<string, unknown>;
}

interface InitializeTransactionResponse {
  status: boolean;
  message: string;
  data: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

export async function initializeTransaction(
  params: InitializeTransactionParams
): Promise<InitializeTransactionResponse> {
  return paystackFetch<InitializeTransactionResponse>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: params.email,
      amount: params.amount,
      reference: params.reference,
      callback_url: params.callbackUrl,
      channels: params.channels,
      metadata: params.metadata,
    }),
  });
}

export interface VerifyTransactionResponse {
  status: boolean;
  message: string;
  data: {
    status: string;
    reference: string;
    amount: number;
    paid_at: string;
    channel: string;
    customer: {
      email: string;
      customer_code: string;
    };
    authorization: {
      authorization_code: string;
      card_type: string;
      last4: string;
      exp_month: string;
      exp_year: string;
      reusable: boolean;
      channel: string;
    };
    metadata: Record<string, unknown>;
  };
}

export async function verifyTransaction(
  reference: string
): Promise<VerifyTransactionResponse> {
  return paystackFetch<VerifyTransactionResponse>(
    `/transaction/verify/${reference}`
  );
}

export interface ChargeAuthorizationParams {
  authorizationCode: string;
  email: string;
  amount: number; // in kobo
  reference: string;
}

interface ChargeAuthorizationResponse {
  status: boolean;
  message: string;
  data: {
    status: string;
    reference: string;
    amount: number;
    paid_at: string;
  };
}

export async function chargeAuthorization(
  params: ChargeAuthorizationParams
): Promise<ChargeAuthorizationResponse> {
  return paystackFetch<ChargeAuthorizationResponse>(
    "/transaction/charge_authorization",
    {
      method: "POST",
      body: JSON.stringify({
        authorization_code: params.authorizationCode,
        email: params.email,
        amount: params.amount,
        reference: params.reference,
      }),
    }
  );
}

export function verifyWebhookSignature(
  body: string,
  signature: string
): boolean {
  const hash = crypto
    .createHmac("sha512", PAYSTACK_SECRET)
    .update(body)
    .digest("hex");

  try {
    return crypto.timingSafeEqual(
      Buffer.from(hash),
      Buffer.from(signature)
    );
  } catch {
    return false;
  }
}
