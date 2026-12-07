"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  KeyRound,
  RefreshCw,
  ArrowLeft,
  ArrowRight,
  LogOut,
} from "lucide-react";
import { buildWhatsAppInviteMessage } from "@/lib/upi";

export default function SetupPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Step 1
  const [partner1Name, setPartner1Name] = useState("");
  const [partner2Name, setPartner2Name] = useState("");
  const [weddingDate, setWeddingDate] = useState("");
  const [city, setCity] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [welcomeNote, setWelcomeNote] = useState(
    "Your presence and blessings are the greatest gift! If you'd like to contribute to our new home or send Shagun, you can do so here."
  );
  const [slug, setSlug] = useState("");

  // Step 2
  const [wishlistEnabled, setWishlistEnabled] = useState(true);
  const [shagunEnabled, setShagunEnabled] = useState(true);
  const [upiId, setUpiId] = useState("");
  const [payoutProvider, setPayoutProvider] = useState<
    "DIRECT_UPI" | "RAZORPAY_ROUTE" | "CASHFREE_SPLIT"
  >("DIRECT_UPI");
  const [bankAccountLast4, setBankAccountLast4] = useState("");

  // Step 3 (Share & Desk PIN)
  const [deskPin, setDeskPin] = useState("");
  const [hasExistingPin, setHasExistingPin] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  useEffect(() => {
    fetch("/api/events")
      .then(async (res) => {
        if (res.status === 401) {
          router.replace("/");
          return;
        }
        const data = await res.json();
        if (data?.event) {
          const ev = data.event;
          setPartner1Name(ev.partner1Name || "");
          setPartner2Name(ev.partner2Name || "");
          setWeddingDate(ev.weddingDate ? ev.weddingDate.slice(0, 10) : "");
          setCity(ev.city || "");
          setCoverImageUrl(ev.coverImageUrl || "");
          setWelcomeNote(ev.welcomeNote || "");
          setSlug(ev.slug || "");
          setWishlistEnabled(ev.wishlistEnabled);
          setShagunEnabled(ev.shagunEnabled);
          setUpiId(ev.upiId || "");
          setPayoutProvider(ev.payoutProvider || "DIRECT_UPI");
          setBankAccountLast4(ev.bankAccountLast4 || "");
          setHasExistingPin(Boolean(ev.hasDeskPin));
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [router]);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const micrositeUrl = slug ? `${origin}/${slug}` : "";

  useEffect(() => {
    if (!micrositeUrl) return;
    QRCode.toDataURL(micrositeUrl, { width: 320, margin: 2 }).then(setQrDataUrl);
  }, [micrositeUrl]);

  function generateRandomPin() {
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    setDeskPin(pin);
  }

  async function saveEvent(advanceToStep?: 1 | 2 | 3) {
    setError("");
    setSaving(true);
    setSavedSuccess(false);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          partner1Name,
          partner2Name,
          weddingDate,
          city,
          coverImageUrl,
          welcomeNote,
          slug,
          wishlistEnabled,
          shagunEnabled,
          upiId,
          payoutProvider,
          bankAccountLast4,
          ...(deskPin ? { deskPin } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save setup");
      } else {
        setSlug(data.event.slug);
        if (deskPin) setHasExistingPin(true);
        setSavedSuccess(true);
        if (advanceToStep) setStep(advanceToStep);
      }
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  function copyText(key: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  }

  async function handleLogout() {
    await fetch("/api/auth/login", { method: "DELETE" });
    router.push("/");
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">
        Loading your wedding setup...
      </div>
    );
  }

  const whatsappInvite =
    slug && partner1Name && partner2Name && weddingDate && city
      ? buildWhatsAppInviteMessage({
          partner1: partner1Name,
          partner2: partner2Name,
          weddingDate,
          city,
          micrositeUrl,
        })
      : "";

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[#EADBC8] bg-white sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-bold text-[#8B1E3F]">ShagunBox Setup</span>
            {slug && (
              <Link
                href="/dashboard"
                className="text-xs font-medium text-gray-600 hover:text-[#8B1E3F] underline"
              >
                Go to Dashboard
              </Link>
            )}
          </div>
          <button
            onClick={handleLogout}
            className="text-xs text-gray-500 hover:text-gray-900 flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto w-full px-4 py-6 space-y-6">
        {/* 3-Step Indicator */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { num: 1, label: "1. Couple & Event" },
            { num: 2, label: "2. Wishlist & UPI" },
            { num: 3, label: "3. Share & Desk PIN" },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num as 1 | 2 | 3)}
              className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition ${
                step === s.num
                  ? "bg-[#8B1E3F] text-white border-[#8B1E3F]"
                  : "bg-white text-gray-600 border-[#EADBC8] hover:border-[#8B1E3F]/50"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
        {savedSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <Check className="w-4 h-4" /> Wedding details saved!
          </div>
        )}

        {/* STEP 1 */}
        {step === 1 && (
          <div className="bg-white border border-[#EADBC8] rounded-2xl p-5 md:p-6 space-y-4">
            <h2 className="text-lg font-bold text-gray-900">
              Couple &amp; Wedding Details
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Partner 1 Name *
                </label>
                <input
                  type="text"
                  value={partner1Name}
                  onChange={(e) => setPartner1Name(e.target.value)}
                  placeholder="Arjun"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Partner 2 Name *
                </label>
                <input
                  type="text"
                  value={partner2Name}
                  onChange={(e) => setPartner2Name(e.target.value)}
                  placeholder="Priya"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Wedding Date *
                </label>
                <input
                  type="date"
                  value={weddingDate}
                  onChange={(e) => setWeddingDate(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  City *
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Jaipur"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Public Microsite Slug (auto-generated if blank)
              </label>
              <div className="flex items-center rounded-xl border border-gray-300 overflow-hidden">
                <span className="px-3 py-2 bg-gray-50 text-xs text-gray-500 border-r border-gray-300">
                  {origin}/
                </span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="arjun-priya"
                  className="flex-1 px-3 py-2 text-sm focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Cover Photo URL (optional)
              </label>
              <input
                type="url"
                value={coverImageUrl}
                onChange={(e) => setCoverImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Welcome Note for Guests
              </label>
              <textarea
                rows={3}
                value={welcomeNote}
                onChange={(e) => setWelcomeNote(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => saveEvent(2)}
                className="rounded-xl bg-[#8B1E3F] text-white px-5 py-2.5 text-sm font-semibold flex items-center gap-2 hover:bg-[#731834] disabled:opacity-60"
              >
                Save &amp; Next <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="bg-white border border-[#EADBC8] rounded-2xl p-5 md:p-6 space-y-5">
            <h2 className="text-lg font-bold text-gray-900">
              Modules &amp; UPI / Payout Setup
            </h2>

            <div className="space-y-3">
              <label className="flex items-center justify-between p-3.5 rounded-xl border border-gray-200 cursor-pointer">
                <div>
                  <div className="font-semibold text-sm text-gray-900">
                    Enable Curated Wishlist
                  </div>
                  <div className="text-xs text-gray-500">
                    Guests can buy online or lock items they&apos;ll bring in person.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={wishlistEnabled}
                  onChange={(e) => setWishlistEnabled(e.target.checked)}
                  className="h-5 w-5 accent-[#8B1E3F]"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-xl border border-gray-200 cursor-pointer">
                <div>
                  <div className="font-semibold text-sm text-gray-900">
                    Enable 1-Tap Digital Shagun (0% Fee UPI)
                  </div>
                  <div className="text-xs text-gray-500">
                    Guests send cash blessings directly via UPI apps.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={shagunEnabled}
                  onChange={(e) => setShagunEnabled(e.target.checked)}
                  className="h-5 w-5 accent-[#8B1E3F]"
                />
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Couple UPI ID (for 1-tap Shagun)
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="arjunpriya@okicici"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Payout Routing Mode
                </label>
                <select
                  value={payoutProvider}
                  onChange={(e) =>
                    setPayoutProvider(
                      e.target.value as
                        | "DIRECT_UPI"
                        | "RAZORPAY_ROUTE"
                        | "CASHFREE_SPLIT"
                    )
                  }
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="DIRECT_UPI">Direct UPI Intent (0% Fee)</option>
                  <option value="RAZORPAY_ROUTE">Razorpay Route (Ready)</option>
                  <option value="CASHFREE_SPLIT">Cashfree Split (Ready)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Bank Account Last 4 Digits (optional)
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={bankAccountLast4}
                  onChange={(e) => setBankAccountLast4(e.target.value)}
                  placeholder="4821"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium flex items-center gap-1"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveEvent(3)}
                className="rounded-xl bg-[#8B1E3F] text-white px-5 py-2.5 text-sm font-semibold flex items-center gap-2 hover:bg-[#731834] disabled:opacity-60"
              >
                Save &amp; Next <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div className="bg-white border border-[#EADBC8] rounded-2xl p-5 md:p-6 space-y-6">
            <h2 className="text-lg font-bold text-gray-900">
              Share Microsite &amp; Venue Desk PIN
            </h2>

            {/* Venue Desk PIN */}
            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-amber-700" />
                  <span className="font-semibold text-sm text-gray-900">
                    Venue Desk 4-Digit PIN
                  </span>
                </div>
                {hasExistingPin && !deskPin && (
                  <span className="text-xs text-emerald-700 font-medium">
                    PIN is active
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-600">
                Share this PIN with cousins/organizers managing the reception gift
                table at <code className="font-mono">/{slug || "your-slug"}/desk</code>.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={4}
                  value={deskPin}
                  onChange={(e) => setDeskPin(e.target.value.replace(/\D/g, ""))}
                  placeholder={hasExistingPin ? "Enter new PIN to change" : "e.g. 4829"}
                  className="w-44 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-mono tracking-widest"
                />
                <button
                  type="button"
                  onClick={generateRandomPin}
                  className="px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs font-medium text-amber-900 flex items-center gap-1.5 hover:bg-amber-100"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Generate PIN
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveEvent()}
                  className="px-4 py-2 rounded-xl bg-[#8B1E3F] text-white text-xs font-semibold hover:bg-[#731834] disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save PIN"}
                </button>
              </div>
            </div>

            {slug ? (
              <div className="grid sm:grid-cols-2 gap-6 items-start">
                {/* QR Code */}
                <div className="p-4 rounded-xl border border-gray-200 flex flex-col items-center text-center space-y-3">
                  <div className="text-xs font-semibold text-gray-700">
                    Wedding Microsite QR
                  </div>
                  {qrDataUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={qrDataUrl}
                      alt="Microsite QR Code"
                      className="w-44 h-44 rounded-lg border border-gray-100"
                    />
                  )}
                  <div className="flex gap-2">
                    {qrDataUrl && (
                      <a
                        href={qrDataUrl}
                        download={`${slug}-wedding-qr.png`}
                        className="px-3 py-1.5 rounded-lg bg-gray-900 text-white text-xs font-medium flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" /> Download QR
                      </a>
                    )}
                    <Link
                      href={`/${slug}`}
                      target="_blank"
                      className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-medium flex items-center gap-1.5 hover:bg-gray-50"
                    >
                      Open <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {/* WhatsApp Invite */}
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-gray-700">
                    Microsite Link
                  </div>
                  <div className="flex gap-2">
                    <input
                      readOnly
                      value={micrositeUrl}
                      className="flex-1 rounded-xl border border-gray-300 bg-gray-50 px-3 py-2 text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => copyText("link", micrositeUrl)}
                      className="px-3 py-2 rounded-xl border border-gray-300 text-xs font-medium flex items-center gap-1"
                    >
                      {copiedKey === "link" ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      Copy
                    </button>
                  </div>

                  <div className="text-xs font-semibold text-gray-700 pt-1">
                    WhatsApp Invite Message
                  </div>
                  <textarea
                    readOnly
                    rows={5}
                    value={whatsappInvite}
                    className="w-full rounded-xl border border-gray-300 bg-gray-50 p-3 text-xs leading-relaxed"
                  />
                  <button
                    type="button"
                    onClick={() => copyText("wa", whatsappInvite)}
                    className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    {copiedKey === "wa" ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copied Invite Message!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy WhatsApp Invite
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-gray-500">
                Save Step 1 first to generate your microsite link and QR code.
              </p>
            )}

            <div className="flex justify-between pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium flex items-center gap-1"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <Link
                href="/dashboard"
                className="rounded-xl bg-[#8B1E3F] text-white px-5 py-2.5 text-sm font-semibold flex items-center gap-2 hover:bg-[#731834]"
              >
                Go to Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
