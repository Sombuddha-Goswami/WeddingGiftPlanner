import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCoupleSession } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCoupleSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const entry = await prisma.giftEntry.findUnique({
    where: { id },
    include: { event: { select: { userId: true } } },
  });

  if (!entry || entry.event.userId !== session.userId) {
    return NextResponse.json({ error: "Entry not found" }, { status: 404 });
  }

  const body = await req.json();
  const updated = await prisma.giftEntry.update({
    where: { id },
    data: {
      ...(typeof body.thankYouSent === "boolean"
        ? {
            thankYouSent: body.thankYouSent,
            thankYouSentAt: body.thankYouSent ? new Date() : null,
          }
        : {}),
      ...(body.guestPhone !== undefined ? { guestPhone: body.guestPhone || null } : {}),
    },
  });

  return NextResponse.json({ ok: true, entry: updated });
}
