import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const event = await prisma.event.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      partner1Name: true,
      partner2Name: true,
      weddingDate: true,
      city: true,
      coverImageUrl: true,
      welcomeNote: true,
      wishlistEnabled: true,
      shagunEnabled: true,
      upiId: true,
      payoutProvider: true,
      wishlistItems: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      },
    },
  });

  if (!event) {
    return NextResponse.json({ error: "Wedding page not found" }, { status: 404 });
  }

  return NextResponse.json({ event });
}
