"use client";

import { Suspense, use, useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  Gift,
  Heart,
  IndianRupee,
  MapPin,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import { formatInr } from "@/lib/upi";

interface WishlistItem {
  id: string;
  title: string;
  imageUrl: string | null;
  priceInr: number | null;
  productUrl: string | null;
  status: "AVAILABLE" | "RESERVED_IN_PERSON" | "PURCHASED_ONLINE";
}

interface PublicEvent {
  id: string;
  slug: string;
  partner1Name: string;
  partner2Name: string;
  weddingDate: string;
  city: string;
  coverImageUrl: string | null;
  welcomeNote: string | null;
  wishlistEnabled: boolean;
  shagunEnabled: boolean;
  upiId: string | null;
  wishlistItems: WishlistItem[];
}

const PRESET_AMOUNTS = [501, 1100, 2100, 5100];

export default function GuestMicrositePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">
          Loading wedding celebration...
        </div>
      }
    >
      <GuestMicrositeContent params={params} />
    </Suspense>
  );
}

function GuestMicrositeContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [event, setEvent] = useState<PublicEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeTab, setActiveTab] = useState<"shagun" | "wishlist">("shagun");

  // Shagun form state
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestRelation, setGuestRelation] = useState("");
  const [side, setSide] = useState<"BRIDE" | "GROOM" | "BOTH">("BRIDE");
  const [amountInr, setAmountInr] = useState<number>(1100);
  const [customAmount, setCustomAmount] = useState("");
  const [blessingNote, setBlessingNote] = useState("");
  const [submittingShagun, setSubmittingShagun] = useState(false);
  const [shagunStep, setShagunStep] = useState<"form" | "pay" | "confirmed">("form");
  const [shagunResult, setShagunResult] = useState<{
    entryId: string;
    paymentRef: string;
    upiDeepLink: string | null;
    upiId: string | null;
    amount: number;
  } | null>(null);
  const [upiQrDataUrl, setUpiQrDataUrl] = useState("");

  // Wishlist claim modal state
  const [claimItem, setClaimItem] = useState<WishlistItem | null>(null);
  const [claimMode, setClaimMode] = useState<"ONLINE" | "IN_PERSON">("IN_PERSON");
  const [claimName, setClaimName] = useState("");
  const [claimPhone, setClaimPhone] = useState("");
  const [claimSide, setClaimSide] = useState<"BRIDE" | "GROOM" | "BOTH">("BRIDE");
  const [claimNote, setClaimNote] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState("");

  const loadEvent = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/${slug}`);
      if (res.status === 404) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      const data = await res.json();
      setEvent(data.event);
      if (data.event && !data.event.shagunEnabled && data.event.wishlistEnabled) {
        setActiveTab("wishlist");
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  useEffect(() => {
    if (shagunResult?.upiDeepLink) {
      QRCode.toDataURL(shagunResult.upiDeepLink, { width: 240, margin: 2 }).then(
        setUpiQrDataUrl
      );
    }
  }, [shagunResult]);

  async function handleShagunSubmit(e: React.FormEvent) {
    e.preventDefault();
    const finalAmount = customAmount ? Number(customAmount) : amountInr;
    if (!guestName.trim() || !finalAmount || finalAmount < 1) return;

    setSubmittingShagun(true);
    try {
      const res = await fetch("/api/shagun", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          guestName,
          guestPhone,
          guestRelation,
          side,
          amountInr: finalAmount,
          blessingNote,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setShagunResult({
          entryId: data.entry.id,
          paymentRef: data.entry.paymentRef,
          upiDeepLink: data.upiDeepLink,
          upiId: data.upiId,
          amount: finalAmount,
        });
        setShagunStep("pay");
      }
    } finally {
      setSubmittingShagun(false);
    }
  }

  async function confirmUpiPayment() {
    if (!shagunResult) return;
    await fetch("/api/shagun", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entryId: shagunResult.entryId }),
    });
    setShagunStep("confirmed");
  }

  async function handleClaimSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!claimItem || !claimName.trim()) return;
    setClaimError("");
    setClaiming(true);
    try {
      const res = await fetch(`/api/wishlist/${claimItem.id}/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: claimMode,
          guestName: claimName,
          guestPhone: claimPhone,
          side: claimSide,
          blessingNote: claimNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setClaimError(data.error || "Could not reserve gift.");
      } else {
        setClaimItem(null);
        setClaimName("");
        setClaimPhone("");
        setClaimNote("");
        await loadEvent();
      }
    } finally {
      setClaiming(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">
        Loading wedding celebration...
      </div>
    );
  }

  if (notFound || !event) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
        <h1 className="text-xl font-bold text-gray-900">Wedding Page Not Found</h1>
        <p className="text-sm text-gray-500 mt-1">
          Please check the link shared by the couple.
        </p>
      </div>
    );
  }

  const coupleNames = `${event.partner1Name} & ${event.partner2Name}`;
  const formattedDate = new Date(event.weddingDate).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="min-h-screen pb-16">
      {/* Hero Banner */}
      <div className="relative bg-gradient-to-b from-[#8B1E3F] to-[#65132C] text-white">
        {event.coverImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.coverImageUrl}
            alt={coupleNames}
            className="absolute inset-0 w-full h-full object-cover opacity-30"
          />
        )}
        <div className="relative max-w-2xl mx-auto px-4 py-10 md:py-14 text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Wedding Celebration
          </div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            {coupleNames}
          </h1>
          <div className="flex items-center justify-center gap-4 text-xs md:text-sm text-amber-100">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> {formattedDate}
            </span>
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> {event.city}
            </span>
          </div>
          {event.welcomeNote && (
            <p className="text-xs md:text-sm text-white/90 max-w-lg mx-auto leading-relaxed pt-2">
              {event.welcomeNote}
            </p>
          )}
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-4 -mt-5 relative z-10 space-y-5">
        {/* Module Tabs */}
        {event.wishlistEnabled && event.shagunEnabled && (
          <div className="bg-white border border-[#EADBC8] rounded-2xl p-1.5 grid grid-cols-2 gap-1.5 shadow-sm">
            <button
              onClick={() => setActiveTab("shagun")}
              className={`py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition ${
                activeTab === "shagun"
                  ? "bg-[#8B1E3F] text-white"
                  : "text-gray-700 hover:bg-amber-50"
              }`}
            >
              <IndianRupee className="w-4 h-4" /> Send Shagun
            </button>
            <button
              onClick={() => setActiveTab("wishlist")}
              className={`py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition ${
                activeTab === "wishlist"
                  ? "bg-[#8B1E3F] text-white"
                  : "text-gray-700 hover:bg-amber-50"
              }`}
            >
              <Gift className="w-4 h-4" /> Curated Wishlist
            </button>
          </div>
        )}

        {/* DIGITAL SHAGUN TAB */}
        {activeTab === "shagun" && event.shagunEnabled && (
          <div className="bg-white border border-[#EADBC8] rounded-2xl p-5 md:p-6 shadow-sm">
            {shagunStep === "form" && (
              <form onSubmit={handleShagunSubmit} className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    Send Digital Shagun (0% Fee)
                  </h2>
                  <p className="text-xs text-gray-500">
                    100% of your blessing goes directly to {coupleNames} via UPI.
                  </p>
                </div>

                {/* Preset Chips */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-2">
                    Choose Shagun Amount
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {PRESET_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setAmountInr(amt);
                          setCustomAmount("");
                        }}
                        className={`py-2.5 rounded-xl text-sm font-bold border transition ${
                          !customAmount && amountInr === amt
                            ? "bg-[#8B1E3F] text-white border-[#8B1E3F]"
                            : "bg-amber-50/60 text-gray-800 border-[#EADBC8] hover:border-[#8B1E3F]"
                        }`}
                      >
                        {formatInr(amt)}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={1}
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    placeholder="Or enter custom amount (₹)"
                    className="mt-2.5 w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="e.g., Ramesh Sharma"
                      className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      WhatsApp / Phone (for Thank-You)
                    </label>
                    <input
                      type="tel"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="9876543210"
                      className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Relation
                    </label>
                    <input
                      type="text"
                      value={guestRelation}
                      onChange={(e) => setGuestRelation(e.target.value)}
                      placeholder="e.g., Mama ji, College Friend"
                      className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Side
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(["BRIDE", "GROOM", "BOTH"] as const).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setSide(s)}
                          className={`py-2 rounded-xl text-xs font-semibold border ${
                            side === s
                              ? "bg-[#8B1E3F] text-white border-[#8B1E3F]"
                              : "bg-white text-gray-700 border-gray-300"
                          }`}
                        >
                          {s === "BRIDE" ? "Bride" : s === "GROOM" ? "Groom" : "Both"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Blessing Note
                  </label>
                  <textarea
                    rows={2}
                    value={blessingNote}
                    onChange={(e) => setBlessingNote(e.target.value)}
                    placeholder="Wishing you both a lifetime of happiness!"
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingShagun}
                  className="w-full rounded-xl bg-[#8B1E3F] hover:bg-[#731834] text-white font-semibold py-3 text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
                >
                  <Heart className="w-4 h-4" />
                  {submittingShagun
                    ? "Preparing UPI..."
                    : `Proceed to Pay ${formatInr(
                        customAmount ? Number(customAmount) : amountInr
                      )}`}
                </button>
              </form>
            )}

            {shagunStep === "pay" && shagunResult && (
              <div className="text-center space-y-5 py-2">
                <div>
                  <div className="text-xs text-gray-500">Shagun Amount</div>
                  <div className="text-3xl font-bold text-[#8B1E3F]">
                    {formatInr(shagunResult.amount)}
                  </div>
                  {shagunResult.upiId && (
                    <div className="text-xs text-gray-600 mt-1">
                      UPI ID: <span className="font-mono">{shagunResult.upiId}</span>
                    </div>
                  )}
                </div>

                {shagunResult.upiDeepLink ? (
                  <>
                    <a
                      href={shagunResult.upiDeepLink}
                      className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 text-sm flex items-center justify-center gap-2"
                    >
                      <Smartphone className="w-4 h-4" /> 1-Tap Pay via UPI App (GPay / PhonePe / Paytm)
                    </a>

                    {upiQrDataUrl && (
                      <div className="flex flex-col items-center space-y-1.5">
                        <span className="text-xs text-gray-500">
                          Or scan with any UPI app
                        </span>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={upiQrDataUrl}
                          alt="UPI QR"
                          className="w-44 h-44 rounded-xl border border-gray-200"
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <div className="p-3 rounded-xl bg-amber-50 text-xs text-amber-800">
                    The couple hasn&apos;t added a UPI ID yet, but your blessing
                    has been recorded!
                  </div>
                )}

                <button
                  type="button"
                  onClick={confirmUpiPayment}
                  className="w-full rounded-xl bg-[#8B1E3F] text-white font-semibold py-2.5 text-sm"
                >
                  I&apos;ve Completed the Payment
                </button>
              </div>
            )}

            {shagunStep === "confirmed" && shagunResult && (
              <div className="text-center space-y-4 py-4">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">
                  Shagun Confirmed! 🙏
                </h3>
                <p className="text-sm text-gray-600">
                  Thank you, <strong>{guestName}</strong>, for your blessing of{" "}
                  <strong>{formatInr(shagunResult.amount)}</strong> to{" "}
                  {coupleNames}.
                </p>
                <div className="p-3 rounded-xl bg-[#FFFBF5] border border-[#EADBC8] text-xs font-mono text-gray-600">
                  Ref: {shagunResult.paymentRef}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShagunStep("form");
                    setShagunResult(null);
                    setBlessingNote("");
                  }}
                  className="text-xs font-semibold text-[#8B1E3F] underline"
                >
                  Send another Shagun
                </button>
              </div>
            )}
          </div>
        )}

        {/* WISHLIST TAB */}
        {activeTab === "wishlist" && event.wishlistEnabled && (
          <div className="space-y-3">
            {event.wishlistItems.length === 0 ? (
              <div className="bg-white border border-[#EADBC8] rounded-2xl p-8 text-center text-sm text-gray-500">
                No wishlist items added yet. You can send digital Shagun instead!
              </div>
            ) : (
              event.wishlistItems.map((item) => {
                const isAvailable = item.status === "AVAILABLE";
                return (
                  <div
                    key={item.id}
                    className="bg-white border border-[#EADBC8] rounded-2xl p-4 flex flex-col sm:flex-row gap-4 shadow-xs"
                  >
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full sm:w-24 h-40 sm:h-24 rounded-xl object-cover border border-gray-100 shrink-0"
                      />
                    ) : (
                      <div className="w-full sm:w-24 h-28 sm:h-24 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                        <Gift className="w-8 h-8 text-[#8B1E3F]" />
                      </div>
                    )}

                    <div className="flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-semibold text-gray-900 text-sm md:text-base">
                            {item.title}
                          </h3>
                          {!isAvailable && (
                            <span className="shrink-0 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                              Gifted
                            </span>
                          )}
                        </div>
                        {item.priceInr && (
                          <div className="text-sm font-bold text-[#8B1E3F] mt-1">
                            {formatInr(item.priceInr)}
                          </div>
                        )}
                      </div>

                      {isAvailable && (
                        <div className="flex flex-wrap gap-2">
                          {item.productUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                window.open(item.productUrl!, "_blank", "noopener,noreferrer");
                                setClaimMode("ONLINE");
                                setClaimItem(item);
                              }}
                              className="px-3.5 py-2 rounded-xl bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-semibold flex items-center gap-1.5"
                            >
                              Buy Online <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setClaimMode("IN_PERSON");
                              setClaimItem(item);
                            }}
                            className="px-3.5 py-2 rounded-xl border border-[#8B1E3F] text-[#8B1E3F] hover:bg-[#8B1E3F]/5 text-xs font-semibold"
                          >
                            I&apos;ll bring this in person
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </main>

      {/* Claim / Confirm Wishlist Modal */}
      {claimItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleClaimSubmit}
            className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-gray-900 text-base">
                  {claimMode === "ONLINE"
                    ? "Confirm Online Purchase"
                    : "Reserve Gift (Bringing in Person)"}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">{claimItem.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setClaimItem(null)}
                className="p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Your Name *
              </label>
              <input
                type="text"
                required
                value={claimName}
                onChange={(e) => setClaimName(e.target.value)}
                placeholder="e.g., Neha Verma"
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Phone (optional)
                </label>
                <input
                  type="tel"
                  value={claimPhone}
                  onChange={(e) => setClaimPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Side
                </label>
                <select
                  value={claimSide}
                  onChange={(e) =>
                    setClaimSide(e.target.value as "BRIDE" | "GROOM" | "BOTH")
                  }
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="BRIDE">Bride Side</option>
                  <option value="GROOM">Groom Side</option>
                  <option value="BOTH">Both</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Blessing Note (optional)
              </label>
              <input
                type="text"
                value={claimNote}
                onChange={(e) => setClaimNote(e.target.value)}
                placeholder="Congratulations!"
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            {claimError && (
              <p className="text-xs text-red-600 bg-red-50 p-2 rounded-lg">
                {claimError}
              </p>
            )}

            <button
              type="submit"
              disabled={claiming}
              className="w-full rounded-xl bg-[#8B1E3F] text-white font-semibold py-2.5 text-sm disabled:opacity-60"
            >
              {claiming ? "Locking Gift..." : "Confirm & Lock Gift"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
