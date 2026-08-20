export type ParticipantMode = "competitor" | "curious" | null;
export type PaymentStatus = "not_required" | "awaiting_payment" | "pending" | "approved" | "rejected";
export type UserRole = "athlete" | "admin";

export type UserProfile = {
  id: string;
  email: string;
  name: string;
  phone: string;
  age: number;
  photoUrl: string | null;
  participantMode: ParticipantMode;
  paymentStatus: PaymentStatus;
  role: UserRole;
  paymentSubmittedAt: string | null;
  createdAt: string;
  canUpgradeToCompetitor: boolean;
};

export type PendingPayment = {
  id: string;
  name: string;
  email: string;
  phone: string;
  age: number;
  photoUrl: string | null;
  paymentSubmittedAt: string | null;
};
