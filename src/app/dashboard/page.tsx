"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import * as XLSX from "xlsx";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Gift,
  IndianRupee,
  LogOut,
  MessageCircle,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
} from "lucide-react";
import { buildWhatsAppThankYouUrl, formatInr } from "@/lib/upi";

interface WishlistItem {
  id: string;
  title: string;
  imageUrl: string | null;
  priceInr: number | null;
  productUrl: string | null;
  status: "AVAILABLE" | "RESERVED_IN_PERSON" | "PURCHASED_ONLINE";
}

interface EventData {
  id: string;
  slug: string;
  partner1Name: string;
  partner2Name: string;
  city: string;
  wishlistItems: WishlistItem[];
}

interface LedgerEntry {
  id: string;
  source: "WISHLIST_ONLINE" | "WISHLIST_IN_PERSON" | "DIGITAL_SHAGUN" | "VENUE_DESK";
  category: "CASH" | "PHYSICAL";
  guestName: string;
  guestPhone: string | null;
  guestRelation: string | null;
  side: "BRIDE" | "GROOM" | "BOTH";
  amountInr: number | null;
  itemDescription: string | null;
  blessingNote: string | null;
  photoUrl: string | null;
  paymentStatus: string;
  paymentRef: string | null;
  thankYouSent: boolean;
  createdAt: string;
  wishlistItem?: { title: string; imageUrl: string | null } | null;
}

interface LedgerSummary {
  totalEntries: number;
  totalCashInr: number;
  physicalCount: number;
  brideCount: number;
  groomCount: number;
  pendingThankYou: number;
}

export default function DashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"ledger" | "wishlist">("ledger");
  const [loading, setLoading] = useState(true);
  const [event, setEvent] = useState<EventData | null>(null);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [summary, setSummary] = useState<LedgerSummary | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [sideFilter, setSideFilter] = useState("ALL");
  const [catFilter, setCatFilter] = useState("ALL");
  const [tyFilter, setTyFilter] = useState("ALL");

  // Wishlist add state
  const [productUrl, setProductUrl] = useState("");
  const [scraping, setScraping] = useState(false);
  const [scrapeError, setScrapeError] = useState("");
  const [itemTitle, setItemTitle] = useState("");
  const [itemImage, setItemImage] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [addingItem, setAddingItem] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [evRes, ledRes] = await Promise.all([
        fetch("/api/events"),
        fetch("/api/ledger"),
      ]);
      if (evRes.status === 401 || ledRes.status === 401) {
        router.replace("/");
        return;
      }
      const evData = await evRes.json();
      if (!evData?.event) {
        router.replace("/setup");
        return;
      }
      const ledData = await ledRes.json();
      setEvent(evData.event);
      setEntries(ledData.entries || []);
      setSummary(ledData.summary || null);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      if (sideFilter !== "ALL" && e.side !== sideFilter) return false;
      if (catFilter !== "ALL" && e.category !== catFilter) return false;
      if (tyFilter === "PENDING" && e.thankYouSent) return false;
      if (tyFilter === "SENT" && !e.thankYouSent) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = [
          e.guestName,
          e.guestRelation,
          e.itemDescription,
          e.blessingNote,
          e.wishlistItem?.title,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, sideFilter, catFilter, tyFilter, search]);

  async function handleScrape() {
    if (!productUrl.trim()) return;
    setScrapeError("");
    setScraping(true);
    try {
      const res = await fetch("/api/og-scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: productUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setScrapeError(data.error || "Could not fetch product info.");
      } else {
        if (data.title) setItemTitle(data.title);
        if (data.imageUrl) setItemImage(data.imageUrl);
        if (data.priceInr) setItemPrice(String(data.priceInr));
      }
    } catch {
      setScrapeError("Network error while fetching URL.");
    } finally {
      setScraping(false);
    }
  }

  async function handleAddWishlistItem(e: React.FormEvent) {
    e.preventDefault();
    if (!itemTitle.trim()) return;
    setAddingItem(true);
    try {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: itemTitle,
          imageUrl: itemImage || null,
          priceInr: itemPrice ? Number(itemPrice) : null,
          productUrl: productUrl || null,
        }),
      });
      if (res.ok) {
        setProductUrl("");
        setItemTitle("");
        setItemImage("");
        setItemPrice("");
        await loadData();
      }
    } finally {
      setAddingItem(false);
    }
  }

  async function handleDeleteWishlistItem(id: string) {
    await fetch(`/api/wishlist/${id}`, { method: "DELETE" });
    await loadData();
  }

  async function toggleThankYou(entry: LedgerEntry) {
    const res = await fetch(`/api/ledger/${entry.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ thankYouSent: !entry.thankYouSent }),
    });
    if (res.ok) {
      await loadData();
    }
  }

  function exportLedger(format: "xlsx" | "csv") {
    const rows = filteredEntries.map((e) => ({
      Date: new Date(e.createdAt).toLocaleDateString("en-IN"),
      Guest: e.guestName,
      Phone: e.guestPhone || "",
      Relation: e.guestRelation || "",
      Side: e.side,
      Source: e.source,
      Category: e.category,
      "Amount (INR)": e.amountInr ?? "",
      "Gift / Description": e.wishlistItem?.title || e.itemDescription || "",
      "Blessing Note": e.blessingNote || "",
      "Payment Status": e.paymentStatus,
      "Thank You Sent": e.thankYouSent ? "Yes" : "No",
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Gift Ledger");
    const filename = `${event?.slug || "wedding"}-gift-ledger.${format}`;
    XLSX.writeFile(wb, filename, { bookType: format === "csv" ? "csv" : "xlsx" });
  }

  async function handleLogout() {
    await fetch("/api/auth/login", { method: "DELETE" });
    router.push("/");
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">
        Loading dashboard...
      </div>
    );
  }

  if (!event) return null;
  const coupleNames = `${event.partner1Name} & ${event.partner2Name}`;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-[#EADBC8] bg-white sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-bold text-[#8B1E3F] truncate">
              {coupleNames}
            </span>
            <Link
              href={`/${event.slug}`}
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-medium hover:bg-amber-200"
            >
              /{event.slug} <ExternalLink className="w-3 h-3" />
            </Link>
            <Link
              href={`/${event.slug}/desk`}
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 font-medium hover:bg-emerald-200"
            >
              Venue Desk <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/setup"
              className="text-xs font-medium text-gray-700 hover:text-[#8B1E3F] flex items-center gap-1"
            >
              <Settings className="w-3.5 h-3.5" /> Setup &amp; QR
            </Link>
            <button
              onClick={handleLogout}
              className="text-xs text-gray-500 hover:text-gray-900 flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto w-full px-4 py-6 space-y-6">
        {/* Tabs */}
        <div className="flex gap-2">
          <button
            onClick={() => setTab("ledger")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition ${
              tab === "ledger"
                ? "bg-[#8B1E3F] text-white"
                : "bg-white border border-[#EADBC8] text-gray-700"
            }`}
          >
            <IndianRupee className="w-4 h-4" /> Unified Gift Ledger (
            {entries.length})
          </button>
          <button
            onClick={() => setTab("wishlist")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition ${
              tab === "wishlist"
                ? "bg-[#8B1E3F] text-white"
                : "bg-white border border-[#EADBC8] text-gray-700"
            }`}
          >
            <Gift className="w-4 h-4" /> Wishlist Manager (
            {event.wishlistItems.length})
          </button>
        </div>

        {/* LEDGER TAB */}
        {tab === "ledger" && (
          <div className="space-y-5">
            {/* Summary Cards */}
            {summary && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-white border border-[#EADBC8] rounded-2xl p-4">
                  <div className="text-xs text-gray-500">Total Cash / Shagun</div>
                  <div className="text-2xl font-bold text-[#8B1E3F] mt-1">
                    {formatInr(summary.totalCashInr)}
                  </div>
                </div>
                <div className="bg-white border border-[#EADBC8] rounded-2xl p-4">
                  <div className="text-xs text-gray-500">Physical Gifts</div>
                  <div className="text-2xl font-bold text-gray-900 mt-1">
                    {summary.physicalCount}
                  </div>
                </div>
                <div className="bg-white border border-[#EADBC8] rounded-2xl p-4">
                  <div className="text-xs text-gray-500">Bride / Groom Side</div>
                  <div className="text-xl font-bold text-gray-900 mt-1">
                    {summary.brideCount} / {summary.groomCount}
                  </div>
                </div>
                <div className="bg-white border border-[#EADBC8] rounded-2xl p-4">
                  <div className="text-xs text-gray-500">Pending Thank-Yous</div>
                  <div className="text-2xl font-bold text-amber-600 mt-1">
                    {summary.pendingThankYou}
                  </div>
                </div>
              </div>
            )}

            {/* Filters & Export */}
            <div className="bg-white border border-[#EADBC8] rounded-2xl p-4 flex flex-wrap gap-3 items-center justify-between">
              <div className="flex flex-wrap gap-2 items-center flex-1">
                <div className="relative min-w-[200px] flex-1 max-w-xs">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search guest or gift..."
                    className="w-full rounded-xl border border-gray-300 pl-9 pr-3 py-1.5 text-sm"
                  />
                </div>
                <select
                  value={sideFilter}
                  onChange={(e) => setSideFilter(e.target.value)}
                  className="rounded-xl border border-gray-300 px-3 py-1.5 text-sm bg-white"
                >
                  <option value="ALL">All Sides</option>
                  <option value="BRIDE">Bride Side</option>
                  <option value="GROOM">Groom Side</option>
                  <option value="BOTH">Both</option>
                </select>
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  className="rounded-xl border border-gray-300 px-3 py-1.5 text-sm bg-white"
                >
                  <option value="ALL">Cash &amp; Physical</option>
                  <option value="CASH">Cash / Shagun</option>
                  <option value="PHYSICAL">Physical Gifts</option>
                </select>
                <select
                  value={tyFilter}
                  onChange={(e) => setTyFilter(e.target.value)}
                  className="rounded-xl border border-gray-300 px-3 py-1.5 text-sm bg-white"
                >
                  <option value="ALL">All Thank-Yous</option>
                  <option value="PENDING">Pending Thank-You</option>
                  <option value="SENT">Sent</option>
                </select>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => exportLedger("csv")}
                  className="px-3 py-1.5 rounded-xl border border-gray-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-gray-50"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
                <button
                  onClick={() => exportLedger("xlsx")}
                  className="px-3 py-1.5 rounded-xl bg-gray-900 text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-gray-800"
                >
                  <Download className="w-3.5 h-3.5" /> Excel
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="bg-white border border-[#EADBC8] rounded-2xl overflow-hidden">
              {filteredEntries.length === 0 ? (
                <div className="p-10 text-center text-sm text-gray-500">
                  No gifts logged yet. Share your microsite{" "}
                  <Link href={`/${event.slug}`} className="text-[#8B1E3F] underline">
                    /{event.slug}
                  </Link>{" "}
                  or log gifts at{" "}
                  <Link
                    href={`/${event.slug}/desk`}
                    className="text-[#8B1E3F] underline"
                  >
                    /{event.slug}/desk
                  </Link>
                  .
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#FFFBF5] border-b border-[#EADBC8] text-xs text-gray-600">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Guest</th>
                        <th className="py-3 px-4 font-semibold">Side</th>
                        <th className="py-3 px-4 font-semibold">Source</th>
                        <th className="py-3 px-4 font-semibold">Gift / Amount</th>
                        <th className="py-3 px-4 font-semibold">Note / Photo</th>
                        <th className="py-3 px-4 font-semibold text-right">
                          Thank You
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredEntries.map((entry) => {
                        const giftLabel =
                          entry.category === "CASH" && entry.amountInr
                            ? `Shagun of ${formatInr(entry.amountInr)}`
                            : entry.wishlistItem?.title ||
                              entry.itemDescription ||
                              "wedding gift";
                        const waUrl = buildWhatsAppThankYouUrl({
                          phone: entry.guestPhone,
                          guestName: entry.guestName,
                          giftLabel,
                          coupleNames,
                        });
                        return (
                          <tr key={entry.id} className="hover:bg-amber-50/30">
                            <td className="py-3 px-4">
                              <div className="font-semibold text-gray-900">
                                {entry.guestName}
                              </div>
                              <div className="text-xs text-gray-500">
                                {[entry.guestRelation, entry.guestPhone]
                                  .filter(Boolean)
                                  .join(" • ") || "Guest"}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 font-medium">
                                {entry.side}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <span className="text-xs font-mono text-gray-600">
                                {entry.source.replace("_", " ")}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              {entry.amountInr ? (
                                <span className="font-bold text-[#8B1E3F]">
                                  {formatInr(entry.amountInr)}
                                </span>
                              ) : null}
                              <div className="text-xs text-gray-700">
                                {entry.wishlistItem?.title ||
                                  entry.itemDescription ||
                                  ""}
                              </div>
                            </td>
                            <td className="py-3 px-4 max-w-[200px]">
                              {entry.blessingNote && (
                                <p className="text-xs text-gray-600 line-clamp-2">
                                  &ldquo;{entry.blessingNote}&rdquo;
                                </p>
                              )}
                              {entry.photoUrl && (
                                <a
                                  href={entry.photoUrl}
                                  target="_blank"
                                  className="text-xs text-[#8B1E3F] underline"
                                >
                                  View Photo
                                </a>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-2">
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => {
                                    if (!entry.thankYouSent) toggleThankYou(entry);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                                </a>
                                <button
                                  onClick={() => toggleThankYou(entry)}
                                  title="Toggle Thank-You Sent"
                                  className={`p-1.5 rounded-lg border text-xs ${
                                    entry.thankYouSent
                                      ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                                      : "border-gray-200 text-gray-400 hover:text-gray-700"
                                  }`}
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* WISHLIST TAB */}
        {tab === "wishlist" && (
          <div className="grid md:grid-cols-12 gap-6 items-start">
            {/* Add Item Form */}
            <form
              onSubmit={handleAddWishlistItem}
              className="md:col-span-5 bg-white border border-[#EADBC8] rounded-2xl p-5 space-y-4"
            >
              <h3 className="font-bold text-gray-900">Add Wishlist Gift</h3>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Paste Product URL (Amazon, Flipkart, etc.)
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={productUrl}
                    onChange={(e) => setProductUrl(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    disabled={scraping || !productUrl}
                    onClick={handleScrape}
                    className="px-3 py-2 rounded-xl bg-amber-100 text-amber-900 text-xs font-semibold flex items-center gap-1 hover:bg-amber-200 disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {scraping ? "Fetching..." : "Auto-fetch"}
                  </button>
                </div>
                {scrapeError && (
                  <p className="text-xs text-amber-700 mt-1">{scrapeError}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Gift Title *
                </label>
                <input
                  type="text"
                  required
                  value={itemTitle}
                  onChange={(e) => setItemTitle(e.target.value)}
                  placeholder="e.g., Dyson Airwrap / Dinner Set"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Approx Price (₹)
                  </label>
                  <input
                    type="number"
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    placeholder="4500"
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Image URL (optional)
                  </label>
                  <input
                    type="url"
                    value={itemImage}
                    onChange={(e) => setItemImage(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={addingItem}
                className="w-full rounded-xl bg-[#8B1E3F] text-white py-2.5 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#731834] disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                {addingItem ? "Adding..." : "Add to Wishlist"}
              </button>
            </form>

            {/* Wishlist Items Grid */}
            <div className="md:col-span-7 space-y-3">
              {event.wishlistItems.length === 0 ? (
                <div className="bg-white border border-[#EADBC8] rounded-2xl p-8 text-center text-sm text-gray-500">
                  Your wishlist is empty. Paste a product link or add an item manually.
                </div>
              ) : (
                event.wishlistItems.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white border border-[#EADBC8] rounded-2xl p-4 flex items-center gap-4"
                  >
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-16 h-16 rounded-xl object-cover border border-gray-100 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                        <Gift className="w-6 h-6 text-[#8B1E3F]" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm text-gray-900 truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5 flex items-center gap-2">
                        <span>{formatInr(item.priceInr)}</span>
                        <span>•</span>
                        <span
                          className={`font-semibold ${
                            item.status === "AVAILABLE"
                              ? "text-emerald-700"
                              : "text-amber-700"
                          }`}
                        >
                          {item.status.replace(/_/g, " ")}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteWishlistItem(item.id)}
                      className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
