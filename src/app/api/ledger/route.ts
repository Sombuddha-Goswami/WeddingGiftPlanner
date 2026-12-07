import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCoupleSession } from "@/lib/auth";

export async function GET() {
  const session = await getCoupleSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const event = await prisma.event.findFirst({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
  });

  if (!event) {
    return NextResponse.json({ entries: [], summary: null });
  }

  const entries = await prisma.giftEntry.findMany({
    where: { eventId: event.id },
    orderBy: { createdAt: "desc" },
    include: {
      wishlistItem: {
        select: { title: true, imageUrl: true },
      },
    },
  });

  const summary = entries.reduce(
    (acc, entry) => {
      if (entry.category === "CASH" && entry.amountInr) {
        acc.totalCashInr += entry.amountInr;
      }
      if (entry.category === "PHYSICAL") {
        acc.physicalCount += 1;
      }
      if (entry.side === "BRIDE") acc.brideCount += 1;
      if (entry.side === "GROOM") acc.groomCount += 1;
      if (!entry.thankYouSent) acc.pendingThankYou += 1;
      return acc;
    },
    {
      totalEntries: entries.length,
      totalCashInr: 0,
      physicalCount: 0,
      brideCount: 0,
      groomCount: 0,
      pendingThankYou: 0,
    }
  );

  return NextResponse.json({ entries, summary, eventSlug: event.slug });
}
