import { pgTable, uuid, text, integer, boolean, timestamp, foreignKey, unique, pgEnum } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

export const paymentMethod = pgEnum("payment_method", ['card', 'transfer'])
export const paymentStatus = pgEnum("payment_status", ['pending', 'success', 'failed'])


export const donors = pgTable("donors", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	name: text().notNull(),
	email: text().notNull(),
	phone: text().notNull(),
	address: text().notNull(),
	amount: integer().notNull(),
	paymentMethod: paymentMethod("payment_method").notNull(),
	billingDay: integer("billing_day"),
	authorizationCode: text("authorization_code"),
	paystackCustomerCode: text("paystack_customer_code"),
	isActive: boolean("is_active").default(true).notNull(),
	unsubscribeToken: text("unsubscribe_token").notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
});

export const payments = pgTable("payments", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	donorId: uuid("donor_id").notNull(),
	amount: integer().notNull(),
	reference: text().notNull(),
	paystackReference: text("paystack_reference"),
	status: paymentStatus().default('pending').notNull(),
	paymentMethod: paymentMethod("payment_method").notNull(),
	paidAt: timestamp("paid_at", { mode: 'string' }),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.donorId],
			foreignColumns: [donors.id],
			name: "payments_donor_id_donors_id_fk"
		}),
	unique("payments_reference_unique").on(table.reference),
]);
