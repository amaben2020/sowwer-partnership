import { z } from "zod";

export const donationFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z
    .string()
    .regex(
      /^(\+234|0)[789]\d{9}$/,
      "Please enter a valid Nigerian phone number"
    ),
  address: z.string().min(5, "Address must be at least 5 characters"),
  amount: z
    .number()
    .min(100, "Minimum donation is NGN 100")
    .max(10_000_000, "Maximum donation is NGN 10,000,000"),
  paymentMethod: z.enum(["card", "transfer"]),
  billingDay: z.number().min(1).max(28).nullable(),
}).superRefine((data, ctx) => {
  if (data.paymentMethod === "card" && !data.billingDay) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Please select a billing day for monthly card charges",
      path: ["billingDay"],
    });
  }
});

export type DonationFormData = z.infer<typeof donationFormSchema>;
