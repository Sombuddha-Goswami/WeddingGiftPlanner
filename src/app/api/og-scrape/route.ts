import { NextRequest, NextResponse } from "next/server";
import * as cheerio from "cheerio";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawUrl = String(body?.url || "").trim();
    if (!rawUrl) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);
    } catch {
      return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(parsedUrl.toString(), {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    if (!response.ok) {
      return NextResponse.json(
        { error: `Could not fetch URL (${response.status}). You can enter details manually.` },
        { status: 422 }
      );
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    const title =
      $('meta[property="og:title"]').attr("content")?.trim() ||
      $('meta[name="twitter:title"]').attr("content")?.trim() ||
      $("title").first().text().trim() ||
      "";

    let imageUrl =
      $('meta[property="og:image"]').attr("content")?.trim() ||
      $('meta[name="twitter:image"]').attr("content")?.trim() ||
      "";

    if (imageUrl && imageUrl.startsWith("/")) {
      imageUrl = `${parsedUrl.origin}${imageUrl}`;
    }

    const rawPrice =
      $('meta[property="product:price:amount"]').attr("content") ||
      $('meta[property="og:price:amount"]').attr("content") ||
      $('meta[name="twitter:data1"]').attr("content") ||
      "";

    let priceInr: number | null = null;
    if (rawPrice) {
      const cleaned = rawPrice.replace(/[^\d.]/g, "");
      const num = Math.round(Number(cleaned));
      if (!Number.isNaN(num) && num > 0) {
        priceInr = num;
      }
    }

    // Fallback: look for ₹ price in page text if meta tag missing
    if (!priceInr) {
      const rupeeMatch = $("body").text().match(/₹\s?([\d,]{2,8})/);
      if (rupeeMatch?.[1]) {
        const num = Number(rupeeMatch[1].replace(/,/g, ""));
        if (!Number.isNaN(num) && num > 0) {
          priceInr = num;
        }
      }
    }

    return NextResponse.json({
      title: title.slice(0, 140),
      imageUrl: imageUrl || null,
      priceInr,
      productUrl: parsedUrl.toString(),
    });
  } catch (err) {
    console.error("OG scrape error:", err);
    return NextResponse.json(
      { error: "Unable to auto-fetch metadata from this site. Please enter details manually." },
      { status: 422 }
    );
  }
}
