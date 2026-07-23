import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatUsdc, formatPct, formatInt } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function Home() {
  const properties = await prisma.property.findMany({
    where: { status: { in: ["OPEN", "FULLY_FUNDED", "OPERATING"] } },
    include: { offering: true, sponsor: true },
    orderBy: { createdAt: "asc" },
    take: 3,
  });

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-zinc-200 bg-gradient-to-b from-emerald-50 to-zinc-50">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center">
          <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#7D00FF]/25 bg-white px-4 py-1.5 text-sm font-semibold text-[#7D00FF] shadow-sm">
            <span className="h-2 w-2 rounded-full bg-[#7D00FF]" />
            Built on the Stellar network · USDC settlement · Soroban contracts
          </p>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl">
            Own real estate, <span className="text-emerald-700">fractionally</span>. Govern it
            transparently.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-zinc-600">
            KOLONY lets verified investors buy tokenized interests in vetted
            properties, receive USDC distributions, and vote on property decisions —
            with every number explained and every transaction on-chain.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/properties"
              className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800"
            >
              Browse properties
            </Link>
            <Link
              href="/how-it-works"
              className="rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
            >
              How it works
            </Link>
          </div>
          <p className="mx-auto mt-6 max-w-xl text-xs font-medium text-zinc-500">
            Currently running on the Stellar <span className="font-bold text-zinc-700">testnet</span> —
            all balances are testnet USDC, not real funds.
          </p>
        </div>
      </section>

      {/* Principles */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              title: "Compliance before transfer",
              body: "No valid transfer unless both parties and the transaction pass configured eligibility rules.",
            },
            {
              title: "Explain every number",
              body: "NAV, yield, fees, and distributions always show their source, method, and timestamp.",
            },
            {
              title: "No false liquidity",
              body: "Lockups, transfer windows, and estimated—not guaranteed—execution are labeled clearly.",
            },
          ].map((p) => (
            <div key={p.title} className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-zinc-900">{p.title}</h3>
              <p className="mt-1.5 text-sm text-zinc-600">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Open offerings */}
      {properties.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 pb-16">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h2 className="text-xl font-semibold text-zinc-900">Open offerings</h2>
              <p className="text-sm text-zinc-500">Testnet demo properties</p>
            </div>
            <Link href="/properties" className="text-sm font-medium text-emerald-700 hover:underline">
              View all →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {properties.map((p) => (
              <Link
                key={p.id}
                href={`/properties/${p.slug}`}
                className="group rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-zinc-900 group-hover:text-emerald-800">
                      {p.name}
                    </h3>
                    <p className="text-sm text-zinc-500">{p.location}</p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                    OPEN
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-zinc-500">Target raise</p>
                    <p className="font-semibold text-zinc-900">{formatUsdc(p.targetRaiseStroops)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">Min investment</p>
                    <p className="font-semibold text-zinc-900">{formatUsdc(p.minInvestmentStroops)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">Projected yield</p>
                    <p className="font-semibold text-zinc-900">{formatPct(p.projectedYieldPct)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">Units</p>
                    <p className="font-semibold text-zinc-900">{formatInt(p.tokenSupply)}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* CTA */}
      <section className="border-t border-zinc-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 text-center">
          <h2 className="text-2xl font-semibold text-zinc-900">Ready to invest?</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-zinc-600">
            Create an account, connect a wallet, and complete verification to start.
          </p>
          <Link
            href="/register"
            className="mt-6 inline-block rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800"
          >
            Get started
          </Link>
        </div>
      </section>
    </div>
  );
}
