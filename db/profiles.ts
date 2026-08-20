import { env } from "cloudflare:workers";
import type { PendingPayment, UserProfile } from "../app/profile-types";

export const CHALLENGE_START_ISO = "2026-09-01T00:00:00-03:00";

type ProfileRow = {
  id: string;
  email: string;
  name: string;
  phone: string;
  age: number;
  photo_key: string | null;
  participant_mode: "competitor" | "curious" | null;
  payment_status: "not_required" | "awaiting_payment" | "pending" | "approved" | "rejected";
  role: "athlete" | "admin";
  payment_submitted_at: string | null;
  created_at: string;
};

export type AppBindings = {
  DB: D1Database;
  UPLOADS: R2Bucket;
  PIX_COPY_PASTE?: string;
};

export function getBindings(): AppBindings {
  return env as unknown as AppBindings;
}

export function canUpgradeToCompetitor(now = Date.now()) {
  return now < new Date(CHALLENGE_START_ISO).getTime();
}

export function toUserProfile(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    phone: row.phone,
    age: row.age,
    photoUrl: row.photo_key ? "/api/profile/photo" : null,
    participantMode: row.participant_mode,
    paymentStatus: row.payment_status,
    role: row.role,
    paymentSubmittedAt: row.payment_submitted_at,
    createdAt: row.created_at,
    canUpgradeToCompetitor: canUpgradeToCompetitor(),
  };
}

export async function getProfileById(userId: string): Promise<UserProfile | null> {
  const row = await getBindings().DB.prepare("SELECT id, email, name, phone, age, photo_key, participant_mode, payment_status, role, payment_submitted_at, created_at FROM profiles WHERE id = ? LIMIT 1")
    .bind(userId)
    .first<ProfileRow>();
  return row ? toUserProfile(row) : null;
}

export async function requireAdminProfile(userId: string): Promise<UserProfile | null> {
  const profile = await getProfileById(userId);
  return profile?.role === "admin" ? profile : null;
}

export async function listPendingPayments(): Promise<PendingPayment[]> {
  const result = await getBindings().DB.prepare("SELECT id, name, email, phone, age, photo_key, payment_submitted_at FROM profiles WHERE participant_mode = 'competitor' AND payment_status = 'pending' ORDER BY payment_submitted_at ASC")
    .all<{ id: string; name: string; email: string; phone: string; age: number; photo_key: string | null; payment_submitted_at: string | null }>();
  return (result.results ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    age: row.age,
    photoUrl: row.photo_key ? `/api/admin/profile-photo?user_id=${encodeURIComponent(row.id)}` : null,
    paymentSubmittedAt: row.payment_submitted_at,
  }));
}
