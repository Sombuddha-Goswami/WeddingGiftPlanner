import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createCoupleSessionToken,
  getCoupleSession,
  normalizeIndianPhone,
  SESSION_COOKIES,
} from "@/lib/auth";

export async function GET() {
  const session = await getCoupleSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      events: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });
  if (!user) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  return NextResponse.json({
    user: { id: user.id, phone: user.phone, name: user.name },
    event: user.events[0] ?? null,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body?.action as string;
    const phone = normalizeIndianPhone(String(body?.phone || ""));

    if (phone.length !== 10) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }

    if (action === "send_otp") {
      // MVP dev OTP provider (swap with MSG91 / Twilio / Supabase Auth in production)
      return NextResponse.json({
        ok: true,
        message: "OTP sent! Use 1234 for MVP testing.",
        devOtp: "1234",
      });
    }

    if (action === "verify_otp") {
      const otp = String(body?.otp || "").trim();
      if (otp !== "1234") {
        return NextResponse.json(
          { error: "Invalid OTP. Use 1234 for MVP testing." },
          { status: 401 }
        );
      }

      const name = body?.name ? String(body.name).trim() : undefined;
      const user = await prisma.user.upsert({
        where: { phone },
        update: name ? { name } : {},
        create: { phone, name },
        include: {
          events: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      });

      const token = createCoupleSessionToken(user.id, user.phone);
      const res = NextResponse.json({
        ok: true,
        user: { id: user.id, phone: user.phone, name: user.name },
        hasEvent: user.events.length > 0,
        event: user.events[0] ?? null,
      });

      res.cookies.set(SESSION_COOKIES.COUPLE_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });

      return res;
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    console.error("Auth error:", err);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIES.COUPLE_COOKIE);
  return res;
}
