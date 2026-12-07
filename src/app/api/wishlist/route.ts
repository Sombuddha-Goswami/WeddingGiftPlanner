import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCoupleSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getCoupleSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    if (!title) {
      return NextResponse.json({ error: "Item title is required" }, { status: 400 });
    }

    const event = await prisma.event.findFirst({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
    });
    if (!event) {
      return NextResponse.json({ error: "Create an event first" }, { status: 400 });
    }

    const priceInr =
      body.priceInr !== undefined && body.priceInr !== null && body.priceInr !== ""
        ? Math.round(Number(body.priceInr))
        : null;

    const item = await prisma.wishlistItem.create({
      data: {
        eventId: event.id,
        title,
        imageUrl: body.imageUrl ? String(body.imageUrl).trim() : null,
        priceInr: priceInr && !Number.isNaN(priceInr) ? priceInr : null,
        productUrl: body.productUrl ? String(body.productUrl).trim() : null,
      },
    });

    return NextResponse.json({ ok: true, item });
  } catch (err) {
    console.error("Create wishlist item error:", err);
    return NextResponse.json({ error: "Failed to add wishlist item" }, { status: 500 });
  }
}
