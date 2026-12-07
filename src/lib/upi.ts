export function formatInr(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(amount)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function buildUpiDeepLink(params: {
  upiId: string;
  payeeName: string;
  amountInr: number;
  note?: string;
  txnRef?: string;
}): string {
  const q = new URLSearchParams({
    pa: params.upiId.trim(),
    pn: params.payeeName.trim(),
    am: String(Math.max(1, Math.round(params.amountInr))),
    cu: "INR",
  });
  if (params.note) q.set("tn", params.note.slice(0, 60));
  if (params.txnRef) q.set("tr", params.txnRef.slice(0, 35));
  return `upi://pay?${q.toString()}`;
}

export function buildWhatsAppThankYouUrl(params: {
  phone?: string | null;
  guestName: string;
  giftLabel: string;
  coupleNames: string;
}): string {
  const message = `Namaste ${params.guestName} ji! 🙏 Thank you so much for your warm blessings and ${params.giftLabel} at our wedding. Your presence & love mean the world to us! — ${params.coupleNames}`;
  const digits = (params.phone || "").replace(/\D/g, "");
  const waNumber =
    digits.length === 10 ? `91${digits}` : digits.length >= 11 ? digits : "";
  const encoded = encodeURIComponent(message);
  return waNumber
    ? `https://wa.me/${waNumber}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function buildWhatsAppInviteMessage(params: {
  partner1: string;
  partner2: string;
  weddingDate: string;
  city: string;
  micrositeUrl: string;
}): string {
  const formattedDate = new Date(params.weddingDate).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return `Namaste! 🙏 With the blessings of our families, ${params.partner1} & ${params.partner2} are tying the knot on ${formattedDate} in ${params.city}.\n\nYour presence is the greatest gift! If you'd like to view our curated wedding wishlist or send digital Shagun blessings, visit our wedding page:\n${params.micrositeUrl}`;
}
