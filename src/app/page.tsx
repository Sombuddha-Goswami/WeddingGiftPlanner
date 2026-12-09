"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Gift,
  IndianRupee,
  NotebookPen,
  Sparkles,
  ArrowRight,
  Phone,
  ShieldCheck,
} from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    fetch("/api/auth/login")
      .then((r) => r.json())
      .then((data) => {
        if (data?.user) {
          router.replace(data.event ? "/dashboard" : "/setup");
        } else {
          setCheckingSession(false);
        }
      })
      .catch(() => setCheckingSession(false));
  }, [router]);

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send_otp", phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send OTP");
      } else {
        setStep("otp");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify_otp", phone, otp, name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid OTP");
      } else {
        router.push(data.hasEvent ? "/dashboard" : "/setup");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-[#EADBC8] bg-white/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-8 w-8 rounded-lg bg-[#8B1E3F] text-white flex items-center justify-center">
              <Gift className="w-4 h-4" />
            </span>
            <span className="font-bold text-lg tracking-tight text-[#8B1E3F]">
              Upahaar
            </span>
          </div>
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
            0% UPI Fee MVP
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-8 md:py-14 grid md:grid-cols-12 gap-8 items-center">
        {/* Left: Hero & Value Props */}
        <div className="md:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#8B1E3F]/10 text-[#8B1E3F] text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            Built for Indian Weddings • No Guest App Required
          </div>

          <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-gray-900 leading-tight">
            One wedding link for{" "}
            <span className="text-[#8B1E3F]">curated gifts</span>,{" "}
            <span className="text-amber-600">1-tap Shagun</span> &amp;{" "}
            <span className="text-gray-800">len-den tracking</span>.
          </h1>

          <p className="text-gray-600 text-base md:text-lg leading-relaxed">
            Avoid duplicate mixer-grinders, collect digital Shagun via 1-tap UPI,
            and capture every physical gift &amp; lifafa at the reception desk in
            10 seconds.
          </p>

          <div className="grid sm:grid-cols-3 gap-3 pt-2">
            <div className="p-4 rounded-xl bg-white border border-[#EADBC8] shadow-xs">
              <Gift className="w-5 h-5 text-[#8B1E3F] mb-2" />
              <h3 className="font-semibold text-sm text-gray-900">
                Curated Wishlist
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Paste any product URL. Guests buy online or reserve in-person.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white border border-[#EADBC8] shadow-xs">
              <IndianRupee className="w-5 h-5 text-amber-600 mb-2" />
              <h3 className="font-semibold text-sm text-gray-900">
                1-Tap UPI Shagun
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Preset ₹501–₹5,100 chips, blessing note &amp; instant confirmation.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white border border-[#EADBC8] shadow-xs">
              <NotebookPen className="w-5 h-5 text-emerald-700 mb-2" />
              <h3 className="font-semibold text-sm text-gray-900">
                Venue Desk &amp; Ledger
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                PIN-protected quick-log + 1-click WhatsApp Thank-You &amp; Excel.
              </p>
            </div>
          </div>
        </div>

        {/* Right: Couple Phone/OTP Login Card */}
        <div className="md:col-span-5">
          <div className="bg-white border border-[#EADBC8] rounded-2xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900">
              Couple Login / Sign Up
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              Set up your wedding microsite in 2 minutes.
            </p>

            {checkingSession ? (
              <div className="py-10 text-center text-sm text-gray-500">
                Checking session...
              </div>
            ) : step === "phone" ? (
              <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Your Name (optional)
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Arjun"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/30 focus:border-[#8B1E3F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Mobile Number (10 digits)
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9876543210"
                      className="w-full rounded-xl border border-gray-300 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/30 focus:border-[#8B1E3F]"
                    />
                  </div>
                </div>
                {error && (
                  <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-[#8B1E3F] hover:bg-[#731834] text-white font-semibold py-2.5 text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
                >
                  {loading ? "Sending OTP..." : "Send OTP"}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0 text-amber-700" />
                  <span>
                    MVP Test Mode: Enter OTP <strong>1234</strong> for{" "}
                    <strong>{phone}</strong>
                  </span>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    4-Digit OTP
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={4}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="1234"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-center tracking-[0.5em] font-mono text-lg focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/30 focus:border-[#8B1E3F]"
                  />
                </div>
                {error && (
                  <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-[#8B1E3F] hover:bg-[#731834] text-white font-semibold py-2.5 text-sm transition disabled:opacity-60"
                >
                  {loading ? "Verifying..." : "Verify & Continue"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStep("phone");
                    setOtp("");
                    setError("");
                  }}
                  className="w-full text-xs text-gray-500 hover:text-gray-800 py-1"
                >
                  Change mobile number
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
