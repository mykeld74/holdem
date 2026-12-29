import { pgTable, serial, integer, text, jsonb, timestamp } from 'drizzle-orm/pg-core';

export const task = pgTable('task', {
	id: serial('id').primaryKey(),
	title: text('title').notNull(),
	priority: integer('priority').notNull().default(1)
});

export * from './auth.schema';

/** One row per poker night. Listed here so `db:push` leaves it alone. */
export const pokerTable = pgTable('poker_table', {
	code: text('code').primaryKey(),
	keyHash: text('key_hash').notNull(),
	rev: integer('rev').notNull(),
	state: jsonb('state').notNull(),
	displaySeen: timestamp('display_seen', { withTimezone: true }),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});
