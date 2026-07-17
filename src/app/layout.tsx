import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "KOLONY — Fractional real estate on Stellar",
    template: "%s · KOLONY",
  },
  description:
    "KOLONY is a compliant fractional real-estate ownership platform built on the Stellar network. Invest in vetted properties with USDC, receive income, and govern your assets.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        <Header />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-zinc-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-2 text-xs text-zinc-600">
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#7D00FF]" />
                <span>
                  Powered by the{" "}
                  <span className="font-semibold text-zinc-900">Stellar network</span>{" "}
                  (testnet) · settled in USDC · smart contracts on Soroban
                </span>
              </p>
              <p className="text-xs text-zinc-500">
                © {new Date().getFullYear()} KOLONY. Demo build — testnet only.
              </p>
            </div>
            <p className="mt-2 text-xs text-zinc-500">
              Not legal, tax, securities, or investment advice. Real-estate
              tokenization requires qualified legal and compliance review.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
