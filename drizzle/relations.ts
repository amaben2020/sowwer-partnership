import { relations } from "drizzle-orm/relations";
import { donors, payments } from "./schema";

export const paymentsRelations = relations(payments, ({one}) => ({
	donor: one(donors, {
		fields: [payments.donorId],
		references: [donors.id]
	}),
}));

export const donorsRelations = relations(donors, ({many}) => ({
	payments: many(payments),
}));