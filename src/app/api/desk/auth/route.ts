import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  createDeskSessionToken,
  getDeskSession,
  SESSION_COOKIES,
} from "@/lib/auth";

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("slug") || "";
  if (!slug) {
    return NextResponse.json({ authenticated: false });
  }
  const session = await getDeskSession(slug);
  return NextResponse.json({ authenticated: Boolean(session) });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const slug = String(body.slug || "").trim();
    const pin = String(body.pin || "").trim();

    if (!slug || !/^\d{4}$/.test(pin)) {
      return NextResponse.json(
        { error: "Please enter a valid 4-digit PIN." },
        { status: 400 }
      );
    }

    const event = await prisma.event.findUnique({
      where: { slug },
      select: { id: true, slug: true, deskPinHash: true },
    });

    if (!event) {
      return NextResponse.json({ error: "Wedding not found" }, { status: 404 });
    }

    if (!event.deskPinHash) {
      return NextResponse.json(
        { error: "Venue Desk PIN has not been set by the couple yet." },
        { status: 403 }
      );
    }

    const valid = await bcrypt.compare(pin, event.deskPinHash);
    if (!valid) {
      return NextResponse.json({ error: "Incorrect 4-digit PIN." }, { status: 401 });
    }

    const token = createDeskSessionToken(event.id, event.slug);
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIES.DESK_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 3,
    });
    return res;
  } catch (err) {
    console.error("Desk auth error:", err);
    return NextResponse.json({ error: "Failed to verify PIN" }, { status: 500 });
  }
}
