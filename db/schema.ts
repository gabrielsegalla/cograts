import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const accounts = sqliteTable("accounts", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: integer("locked_until"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("idx_accounts_email_unique").on(table.email),
]);

export const sessions = sqliteTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: text("user_id").notNull(),
  expiresAt: integer("expires_at").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index("idx_sessions_user_id").on(table.userId),
  index("idx_sessions_expires_at").on(table.expiresAt),
]);

export const profiles = sqliteTable("profiles", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  age: integer("age").notNull(),
  photoKey: text("photo_key"),
  photoContentType: text("photo_content_type"),
  participantMode: text("participant_mode", { enum: ["competitor", "curious"] }),
  paymentStatus: text("payment_status", { enum: ["not_required", "awaiting_payment", "pending", "approved", "rejected"] }).notNull().default("not_required"),
  role: text("role", { enum: ["athlete", "admin"] }).notNull().default("athlete"),
  paymentSubmittedAt: text("payment_submitted_at"),
  paymentReviewedAt: text("payment_reviewed_at"),
  paymentReviewedBy: text("payment_reviewed_by"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("idx_profiles_phone_unique").on(table.phone),
  uniqueIndex("idx_profiles_email_unique").on(table.email),
  index("idx_profiles_payment_review").on(table.participantMode, table.paymentStatus),
]);
