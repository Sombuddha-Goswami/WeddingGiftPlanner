import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildUpiDeepLink } from "@/lib/upi";
import { WeddingSide } from "@prisma/client";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const slug = String(body.slug || "").trim();
    const guestName = String(body.guestName || "").trim();
    const guestPhone = body.guestPhone ? String(body.guestPhone).trim() : null;
    const guestRelation = body.guestRelation ? String(body.guestRelation).trim() : null;
    const blessingNote = body.blessingNote ? String(body.blessingNote).trim() : null;
    const amountInr = Math.round(Number(body.amountInr));
    const side: WeddingSide =
      body.side === "BRIDE" || body.side === "GROOM" ? body.side : "BOTH";

    if (!slug || !guestName || Number.isNaN(amountInr) || amountInr < 1) {
      return NextResponse.json(
        { error: "Guest name and a valid Shagun amount are required." },
        { status: 400 }
      );
    }

    const event = await prisma.event.findUnique({ where: { slug } });
    if (!event || !event.shagunEnabled) {
      return NextResponse.json(
        { error: "Digital Shagun is not enabled for this wedding." },
        { status: 404 }
      );
    }

    const txnRef = `SHG-${Date.now().toString(36).toUpperCase()}`;
    const confirmedPaid = body.confirmedPaid === true;

    const entry = await prisma.giftEntry.create({
      data: {
        eventId: event.id,
        source: "DIGITAL_SHAGUN",
        category: "CASH",
        guestName,
        guestPhone,
        guestRelation,
        side,
        amountInr,
        blessingNote,
        paymentStatus: confirmedPaid ? "PAID" : "PENDING",
        paymentRef: txnRef,
      },
    });

    const upiDeepLink = event.upiId
      ? buildUpiDeepLink({
          upiId: event.upiId,
          payeeName: `${event.partner1Name} & ${event.partner2Name}`,
          amountInr,
          note: `Wedding Shagun from ${guestName}`,
          txnRef,
        })
      : null;

    return NextResponse.json({
      ok: true,
      entry,
      upiDeepLink,
      upiId: event.upiId,
    });
  } catch (err) {
    console.error("Shagun checkout error:", err);
    return NextResponse.json({ error: "Failed to create Shagun entry" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const entryId = String(body.entryId || "").trim();
    const paymentRef = body.paymentRef ? String(body.paymentRef).trim() : undefined;

    if (!entryId) {
      return NextResponse.json({ error: "Entry ID is required" }, { status: 400 });
    }

    const updated = await prisma.giftEntry.update({
      where: { id: entryId },
      data: {
        paymentStatus: "PAID",
        ...(paymentRef ? { paymentRef } : {}),
      },
    });

    return NextResponse.json({ ok: true, entry: updated });
  } catch (err) {
    console.error("Confirm shagun error:", err);
    return NextResponse.json({ error: "Failed to confirm payment" }, { status: 500 });
  }
}
