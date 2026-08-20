import { cookies } from "next/headers";
import { getBindings } from "../db/profiles";

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
const PBKDF2_ITERATIONS = 600_000;
const PASSWORD_HASH_BYTES = 32;
const PROD_COOKIE = "__Host-cograts_session";
const DEV_COOKIE = "cograts_session";

export type AppUser = { userId: string; email: string };

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value: string) {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function randomToken(bytes = 32) {
  return bytesToBase64(crypto.getRandomValues(new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function pbkdf2(password: string, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, PASSWORD_HASH_BYTES * 8);
  return new Uint8Array(bits);
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2-sha256$${PBKDF2_ITERATIONS}$${bytesToBase64(salt)}$${bytesToBase64(hash)}`;
}

export async function verifyPassword(password: string, encodedHash: string) {
  const [algorithm, iterationsValue, saltValue, hashValue] = encodedHash.split("$");
  const iterations = Number(iterationsValue);
  if (algorithm !== "pbkdf2-sha256" || !Number.isInteger(iterations) || iterations < 100_000 || !saltValue || !hashValue) return false;
  try {
    const expected = base64ToBytes(hashValue);
    const actual = await pbkdf2(password, base64ToBytes(saltValue), iterations);
    if (actual.length !== expected.length) return false;
    let difference = 0;
    for (let index = 0; index < actual.length; index += 1) difference |= actual[index] ^ expected[index];
    return difference === 0;
  } catch {
    return false;
  }
}

export async function hashSessionToken(token: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return bytesToBase64(new Uint8Array(digest));
}

export async function createSession() {
  const token = randomToken();
  const tokenHash = await hashSessionToken(token);
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  return { token, tokenHash, expiresAt };
}

export function sessionCookieHeader(request: Request, token: string, maxAge = SESSION_TTL_SECONDS) {
  const secure = new URL(request.url).protocol === "https:";
  const name = secure ? PROD_COOKIE : DEV_COOKIE;
  return `${name}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}

export function clearSessionCookieHeaders(request: Request) {
  const secure = new URL(request.url).protocol === "https:";
  return [
    `${PROD_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0; Secure`,
    `${DEV_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure ? "; Secure" : ""}`,
  ];
}

export async function getSessionToken() {
  const cookieStore = await cookies();
  return cookieStore.get(PROD_COOKIE)?.value ?? cookieStore.get(DEV_COOKIE)?.value ?? null;
}

export async function getAppUser(): Promise<AppUser | null> {
  const token = await getSessionToken();
  if (!token) return null;
  const tokenHash = await hashSessionToken(token);
  const now = Math.floor(Date.now() / 1000);
  const row = await getBindings().DB.prepare("SELECT accounts.id, accounts.email FROM sessions JOIN accounts ON accounts.id = sessions.user_id WHERE sessions.token_hash = ? AND sessions.expires_at > ? LIMIT 1")
    .bind(tokenHash, now)
    .first<{ id: string; email: string }>();
  return row ? { userId: row.id, email: row.email } : null;
}

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isSameOriginRequest(request: Request) {
  const origin = request.headers.get("Origin");
  if (origin) return origin === new URL(request.url).origin;
  return request.headers.get("Sec-Fetch-Site") === "same-origin";
}
