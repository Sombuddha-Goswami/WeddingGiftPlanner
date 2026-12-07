import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShagunBox — Indian Wedding Gift Planner & Registry",
  description:
    "Curated wedding wishlist, 0% fee 1-tap UPI Shagun, Venue Desk gift capture, and unified len-den ledger for Indian couples.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#FFFBF5] text-gray-900">
        {children}
      </body>
    </html>
  );
}
