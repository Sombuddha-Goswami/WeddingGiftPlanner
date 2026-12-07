import crypto from "crypto";
import { cookies } from "next/headers";

const COUPLE_COOKIE = "shagun_couple_session";
const DESK_COOKIE = "shagun_desk_session";

function getSecret(): string {
  return process.env.AUTH_SECRET || "dev-secret-shagun-wedding-planner-2026";
}

function signPayload(payload: object): string {
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken<T>(token: string | undefined): T | null {
  if (!token || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    return JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export interface CoupleSession {
  userId: string;
  phone: string;
  exp: number;
}

export interface DeskSession {
  eventId: string;
  slug: string;
  exp: number;
}

export function createCoupleSessionToken(userId: string, phone: string): string {
  return signPayload({
    userId,
    phone,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 30, // 30 days
  });
}

export function createDeskSessionToken(eventId: string, slug: string): string {
  return signPayload({
    eventId,
    slug,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 3, // 3 days for wedding weekend
  });
}

export async function getCoupleSession(): Promise<CoupleSession | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(COUPLE_COOKIE)?.value;
  const parsed = verifyToken<CoupleSession>(raw);
  if (!parsed || parsed.exp < Date.now()) return null;
  return parsed;
}

export async function getDeskSession(slug: string): Promise<DeskSession | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(DESK_COOKIE)?.value;
  const parsed = verifyToken<DeskSession>(raw);
  if (!parsed || parsed.exp < Date.now() || parsed.slug !== slug) return null;
  return parsed;
}

export const SESSION_COOKIES = {
  COUPLE_COOKIE,
  DESK_COOKIE,
};

export function normalizeIndianPhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

export function slugifyCouple(partner1: string, partner2: string): string {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  const p1 = clean(partner1) || "partner1";
  const p2 = clean(partner2) || "partner2";
  return `${p1}-${p2}`;
}
