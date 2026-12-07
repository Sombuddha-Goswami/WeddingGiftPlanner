import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { getDeskSession } from "@/lib/auth";
import { GiftCategory, WeddingSide } from "@prisma/client";

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let slug = "";
    let guestName = "";
    let guestPhone: string | null = null;
    let side: WeddingSide = "BOTH";
    let category: GiftCategory = "CASH";
    let amountInr: number | null = null;
    let itemDescription: string | null = null;
    let photoUrl: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      slug = String(form.get("slug") || "").trim();
      guestName = String(form.get("guestName") || "").trim();
      guestPhone = form.get("guestPhone") ? String(form.get("guestPhone")).trim() : null;
      const rawSide = String(form.get("side") || "BOTH");
      side = rawSide === "BRIDE" || rawSide === "GROOM" ? rawSide : "BOTH";
      category = form.get("category") === "PHYSICAL" ? "PHYSICAL" : "CASH";
      const rawAmt = form.get("amountInr");
      amountInr = rawAmt ? Math.round(Number(rawAmt)) : null;
      itemDescription = form.get("itemDescription")
        ? String(form.get("itemDescription")).trim()
        : null;

      const file = form.get("photo") as File | null;
      if (file && file.size > 0) {
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        const ext = file.name.split(".").pop()?.replace(/[^a-z0-9]/gi, "") || "jpg";
        const filename = `desk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
        const uploadDir = path.join(process.cwd(), "public", "uploads", "desk");
        await mkdir(uploadDir, { recursive: true });
        await writeFile(path.join(uploadDir, filename), buffer);
        photoUrl = `/uploads/desk/${filename}`;
      }
    } else {
      const body = await req.json();
      slug = String(body.slug || "").trim();
      guestName = String(body.guestName || "").trim();
      guestPhone = body.guestPhone ? String(body.guestPhone).trim() : null;
      side = body.side === "BRIDE" || body.side === "GROOM" ? body.side : "BOTH";
      category = body.category === "PHYSICAL" ? "PHYSICAL" : "CASH";
      amountInr = body.amountInr ? Math.round(Number(body.amountInr)) : null;
      itemDescription = body.itemDescription ? String(body.itemDescription).trim() : null;
      photoUrl = body.photoUrl ? String(body.photoUrl).trim() : null;
    }

    if (!slug || !guestName) {
      return NextResponse.json(
        { error: "Guest name is required." },
        { status: 400 }
      );
    }

    const deskSession = await getDeskSession(slug);
    if (!deskSession) {
      return NextResponse.json(
        { error: "Venue Desk session expired. Please re-enter PIN." },
        { status: 401 }
      );
    }

    const entry = await prisma.giftEntry.create({
      data: {
        eventId: deskSession.eventId,
        source: "VENUE_DESK",
        category,
        guestName,
        guestPhone,
        side,
        amountInr: category === "CASH" && amountInr && !Number.isNaN(amountInr) ? amountInr : null,
        itemDescription:
          category === "PHYSICAL"
            ? itemDescription || "Physical Gift"
            : itemDescription || "Cash Envelope (Lifafa)",
        photoUrl,
        paymentStatus: "NA",
      },
    });

    return NextResponse.json({ ok: true, entry });
  } catch (err) {
    console.error("Desk log error:", err);
    return NextResponse.json({ error: "Failed to log gift" }, { status: 500 });
  }
}
