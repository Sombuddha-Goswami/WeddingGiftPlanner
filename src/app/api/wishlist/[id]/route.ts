import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCoupleSession } from "@/lib/auth";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCoupleSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const item = await prisma.wishlistItem.findUnique({
    where: { id },
    include: { event: { select: { userId: true } } },
  });

  if (!item || item.event.userId !== session.userId) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }

  await prisma.wishlistItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
