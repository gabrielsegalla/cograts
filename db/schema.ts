import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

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
