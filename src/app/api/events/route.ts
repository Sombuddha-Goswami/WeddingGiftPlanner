import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getCoupleSession, slugifyCouple } from "@/lib/auth";
import { PayoutProvider } from "@prisma/client";

export async function GET() {
  const session = await getCoupleSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const event = await prisma.event.findFirst({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    include: {
      wishlistItems: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      },
      _count: {
        select: { giftEntries: true, wishlistItems: true },
      },
    },
  });

  if (!event) {
    return NextResponse.json({ event: null });
  }

  const { deskPinHash, ...safeEvent } = event;
  return NextResponse.json({
    event: {
      ...safeEvent,
      hasDeskPin: Boolean(deskPinHash),
    },
  });
}

export async function POST(req: NextRequest) {
  const session = await getCoupleSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const partner1Name = String(body.partner1Name || "").trim();
    const partner2Name = String(body.partner2Name || "").trim();
    const weddingDateRaw = String(body.weddingDate || "").trim();
    const city = String(body.city || "").trim();

    if (!partner1Name || !partner2Name || !weddingDateRaw || !city) {
      return NextResponse.json(
        { error: "Couple names, wedding date, and city are required." },
        { status: 400 }
      );
    }

    const weddingDate = new Date(weddingDateRaw);
    if (Number.isNaN(weddingDate.getTime())) {
      return NextResponse.json({ error: "Invalid wedding date." }, { status: 400 });
    }

    const existing = await prisma.event.findFirst({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
    });

    let slug = String(body.slug || "").trim().toLowerCase();
    if (!slug) {
      slug = slugifyCouple(partner1Name, partner2Name);
    } else {
      slug = slug.replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
    }

    // Ensure slug uniqueness if creating or changing slug
    const slugConflict = await prisma.event.findUnique({ where: { slug } });
    if (slugConflict && slugConflict.id !== existing?.id) {
      slug = `${slug}-${Math.floor(100 + Math.random() * 900)}`;
    }

    let deskPinHash: string | undefined;
    if (body.deskPin) {
      const pin = String(body.deskPin).trim();
      if (!/^\d{4}$/.test(pin)) {
        return NextResponse.json(
          { error: "Venue Desk PIN must be exactly 4 digits." },
          { status: 400 }
        );
      }
      deskPinHash = await bcrypt.hash(pin, 10);
    }

    const payoutProvider: PayoutProvider =
      body.payoutProvider === "RAZORPAY_ROUTE" || body.payoutProvider === "CASHFREE_SPLIT"
        ? body.payoutProvider
        : "DIRECT_UPI";

    const data = {
      slug,
      partner1Name,
      partner2Name,
      weddingDate,
      city,
      coverImageUrl: body.coverImageUrl ? String(body.coverImageUrl).trim() : null,
      welcomeNote: body.welcomeNote ? String(body.welcomeNote).trim() : null,
      wishlistEnabled: body.wishlistEnabled !== false,
      shagunEnabled: body.shagunEnabled !== false,
      upiId: body.upiId ? String(body.upiId).trim() : null,
      payoutProvider,
      payoutAccountId: body.payoutAccountId ? String(body.payoutAccountId).trim() : null,
      bankAccountLast4: body.bankAccountLast4 ? String(body.bankAccountLast4).trim() : null,
      ...(deskPinHash ? { deskPinHash } : {}),
    };

    const saved = existing
      ? await prisma.event.update({
          where: { id: existing.id },
          data,
        })
      : await prisma.event.create({
          data: {
            ...data,
            userId: session.userId,
          },
        });

    const { deskPinHash: _hidden, ...safeSaved } = saved;
    return NextResponse.json({
      ok: true,
      event: {
        ...safeSaved,
        hasDeskPin: Boolean(_hidden),
      },
    });
  } catch (err) {
    console.error("Save event error:", err);
    return NextResponse.json({ error: "Failed to save event setup" }, { status: 500 });
  }
}
