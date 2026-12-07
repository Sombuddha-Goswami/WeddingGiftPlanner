"use client";

import { Suspense, use, useEffect, useState } from "react";
import { Camera, CheckCircle2, KeyRound, PlusCircle } from "lucide-react";

export default function VenueDeskPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">
          Loading Venue Desk...
        </div>
      }
    >
      <VenueDeskContent params={params} />
    </Suspense>
  );
}

function VenueDeskContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [pin, setPin] = useState("");
  const [authError, setAuthError] = useState("");
  const [verifying, setVerifying] = useState(false);

  // Quick-log form
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [side, setSide] = useState<"BRIDE" | "GROOM">("BRIDE");
  const [category, setCategory] = useState<"CASH" | "PHYSICAL">("CASH");
  const [amountInr, setAmountInr] = useState("");
  const [itemDescription, setItemDescription] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [loggedCount, setLoggedCount] = useState(0);
  const [toast, setToast] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    fetch(`/api/desk/auth?slug=${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((data) => {
        setAuthenticated(Boolean(data.authenticated));
        setChecking(false);
      })
      .catch(() => setChecking(false));
  }, [slug]);

  async function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setVerifying(true);
    try {
      const res = await fetch("/api/desk/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Invalid PIN");
      } else {
        setAuthenticated(true);
      }
    } finally {
      setVerifying(false);
    }
  }

  async function handleQuickLog(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("slug", slug);
      formData.append("guestName", guestName);
      if (guestPhone) formData.append("guestPhone", guestPhone);
      formData.append("side", side);
      formData.append("category", category);
      if (category === "CASH" && amountInr) {
        formData.append("amountInr", amountInr);
      }
      if (itemDescription) {
        formData.append("itemDescription", itemDescription);
      }
      if (photo) {
        formData.append("photo", photo);
      }

      const res = await fetch("/api/desk/log", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) setAuthenticated(false);
        setFormError(data.error || "Failed to save");
      } else {
        setLoggedCount((c) => c + 1);
        setToast(`Saved ${guestName}'s gift!`);
        setTimeout(() => setToast(""), 2500);
        // Reset for next guest in 10s flow
        setGuestName("");
        setGuestPhone("");
        setAmountInr("");
        setItemDescription("");
        setPhoto(null);
      }
    } finally {
      setSaving(false);
    }
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">
        Loading Venue Desk...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <form
          onSubmit={handlePinSubmit}
          className="w-full max-w-xs bg-white border border-[#EADBC8] rounded-2xl p-6 text-center space-y-4 shadow-sm"
        >
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <KeyRound className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900">Venue Desk Mode</h1>
            <p className="text-xs text-gray-500 mt-1">
              Enter the 4-digit PIN for <span className="font-mono">/{slug}</span>
            </p>
          </div>
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            required
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
            placeholder="••••"
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-center text-2xl tracking-[0.6em] font-mono"
          />
          {authError && (
            <p className="text-xs text-red-600 bg-red-50 p-2 rounded-lg">
              {authError}
            </p>
          )}
          <button
            type="submit"
            disabled={verifying}
            className="w-full rounded-xl bg-[#8B1E3F] text-white font-semibold py-2.5 text-sm disabled:opacity-60"
          >
            {verifying ? "Unlocking..." : "Unlock Desk"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-10">
      <header className="bg-[#8B1E3F] text-white px-4 h-14 flex items-center justify-between sticky top-0 z-20">
        <div className="font-bold text-sm">Venue Desk • /{slug}</div>
        <span className="text-xs bg-white/20 px-2.5 py-1 rounded-full font-medium">
          Logged: {loggedCount}
        </span>
      </header>

      <main className="max-w-md mx-auto px-4 py-5 space-y-4">
        {toast && (
          <div className="p-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-2 shadow-sm">
            <CheckCircle2 className="w-4 h-4" /> {toast}
          </div>
        )}

        <form
          onSubmit={handleQuickLog}
          className="bg-white border border-[#EADBC8] rounded-2xl p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-900">10-Second Quick-Log</h2>
            <span className="text-[11px] text-gray-500">Reception Capture</span>
          </div>

          {/* Photo snap */}
          <label className="flex items-center justify-center gap-2 p-3.5 rounded-xl border-2 border-dashed border-[#EADBC8] bg-[#FFFBF5] cursor-pointer hover:border-[#8B1E3F]">
            <Camera className="w-5 h-5 text-[#8B1E3F]" />
            <span className="text-xs font-semibold text-gray-700">
              {photo ? `Selected: ${photo.name}` : "Snap / Upload Gift or Lifafa Photo"}
            </span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => setPhoto(e.target.files?.[0] || null)}
            />
          </label>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Guest Name *
            </label>
            <input
              type="text"
              required
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="e.g., Uncle Gupta"
              className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Side
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(["BRIDE", "GROOM"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSide(s)}
                  className={`py-2.5 rounded-xl text-xs font-semibold border ${
                    side === s
                      ? "bg-[#8B1E3F] text-white border-[#8B1E3F]"
                      : "bg-white text-gray-700 border-gray-300"
                  }`}
                >
                  {s === "BRIDE" ? "Bride Side" : "Groom Side"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Gift Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setCategory("CASH")}
                className={`py-2.5 rounded-xl text-xs font-semibold border ${
                  category === "CASH"
                    ? "bg-amber-600 text-white border-amber-600"
                    : "bg-white text-gray-700 border-gray-300"
                }`}
              >
                Cash Envelope (Lifafa)
              </button>
              <button
                type="button"
                onClick={() => setCategory("PHYSICAL")}
                className={`py-2.5 rounded-xl text-xs font-semibold border ${
                  category === "PHYSICAL"
                    ? "bg-amber-600 text-white border-amber-600"
                    : "bg-white text-gray-700 border-gray-300"
                }`}
              >
                Physical Gift Box
              </button>
            </div>
          </div>

          {category === "CASH" ? (
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Envelope Amount (₹)
              </label>
              <input
                type="number"
                value={amountInr}
                onChange={(e) => setAmountInr(e.target.value)}
                placeholder="1100"
                className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Item Description
              </label>
              <input
                type="text"
                value={itemDescription}
                onChange={(e) => setItemDescription(e.target.value)}
                placeholder="e.g., Silver Pooja Thali / Dinner Set"
                className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Guest Phone (optional, for WhatsApp Thank-You)
            </label>
            <input
              type="tel"
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              placeholder="9876543210"
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          {formError && (
            <p className="text-xs text-red-600 bg-red-50 p-2 rounded-lg">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-[#8B1E3F] hover:bg-[#731834] text-white font-semibold py-3 text-sm flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <PlusCircle className="w-4 h-4" />
            {saving ? "Saving..." : "Save & Next"}
          </button>
        </form>
      </main>
    </div>
  );
}
