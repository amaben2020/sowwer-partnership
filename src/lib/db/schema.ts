import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  uuid,
  pgEnum,
} from "drizzle-orm/pg-core";

export const paymentMethodEnum = pgEnum("payment_method", [
  "card",
  "transfer",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "success",
  "failed",
]);

export const donors = pgTable("donors", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  amount: integer("amount").notNull(), // in kobo
  paymentMethod: paymentMethodEnum("payment_method").notNull(),
  billingDay: integer("billing_day"), // 1-28, null for transfer
  authorizationCode: text("authorization_code"),
  paystackCustomerCode: text("paystack_customer_code"),
  isActive: boolean("is_active").default(true).notNull(),
  unsubscribeToken: text("unsubscribe_token").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  donorId: uuid("donor_id")
    .references(() => donors.id)
    .notNull(),
  amount: integer("amount").notNull(), // in kobo
  reference: text("reference").unique().notNull(),
  paystackReference: text("paystack_reference"),
  status: paymentStatusEnum("status").default("pending").notNull(),
  paymentMethod: paymentMethodEnum("payment_method").notNull(),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Donor = typeof donors.$inferSelect;
export type NewDonor = typeof donors.$inferInsert;
export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;
