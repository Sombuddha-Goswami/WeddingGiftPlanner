import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { WeddingSide } from "@prisma/client";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    const guestName = String(body.guestName || "").trim();
    const guestPhone = body.guestPhone ? String(body.guestPhone).trim() : null;
    const guestRelation = body.guestRelation ? String(body.guestRelation).trim() : null;
    const blessingNote = body.blessingNote ? String(body.blessingNote).trim() : null;
    const mode = body.mode === "ONLINE" ? "ONLINE" : "IN_PERSON";
    const side: WeddingSide =
      body.side === "BRIDE" || body.side === "GROOM" ? body.side : "BOTH";

    if (!guestName) {
      return NextResponse.json({ error: "Your name is required" }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.wishlistItem.findUnique({ where: { id } });
      if (!existing) {
        return { error: "Wishlist item not found", status: 404 as const };
      }
      if (existing.status !== "AVAILABLE") {
        return {
          error: "This gift has already been reserved or purchased by another guest.",
          status: 409 as const,
        };
      }

      const nextStatus = mode === "ONLINE" ? "PURCHASED_ONLINE" : "RESERVED_IN_PERSON";
      const updatedItem = await tx.wishlistItem.update({
        where: { id },
        data: { status: nextStatus },
      });

      const entry = await tx.giftEntry.create({
        data: {
          eventId: existing.eventId,
          source: mode === "ONLINE" ? "WISHLIST_ONLINE" : "WISHLIST_IN_PERSON",
          category: "PHYSICAL",
          wishlistItemId: existing.id,
          guestName,
          guestPhone,
          guestRelation,
          side,
          amountInr: existing.priceInr,
          itemDescription: existing.title,
          blessingNote,
          paymentStatus: "NA",
        },
      });

      return { updatedItem, entry, status: 200 as const };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      ok: true,
      item: result.updatedItem,
      entry: result.entry,
    });
  } catch (err) {
    console.error("Claim wishlist item error:", err);
    return NextResponse.json({ error: "Failed to reserve wishlist item" }, { status: 500 });
  }
}
