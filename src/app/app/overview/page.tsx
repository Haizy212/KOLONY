import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChain } from "@/lib/chain";
import { formatUsdc, formatInt, formatPct, formatDateTime } from "@/lib/money";
import { Card, CardBody, CardHeader, EmptyState, Stat } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const user = await requireUser();

  const wallet = await prisma.wallet.findFirst({ where: { userId: user.id, isDefault: true } });
  const holdings = await prisma.holding.findMany({
    where: { userId: user.id },
    include: { property: true },
  });
  const allocations = await prisma.distributionAllocation.findMany({
    where: { userId: user.id },
    include: { period: true },
    orderBy: { createdAt: "desc" },
  });

  const invested = holdings.reduce((s, h) => s + BigInt(h.costBasisStroops), 0n);
  const estimatedValue = holdings.reduce(
    (s, h) => s + BigInt(h.units) * BigInt(h.property.unitPriceStroops),
    0n
  );
  const incomeReceived = allocations
    .filter((a) => a.claimStatus === "CLAIMED")
    .reduce((s, a) => s + BigInt(a.netShareStroops), 0n);
  const accrued = allocations
    .filter((a) => a.claimStatus === "PENDING")
    .reduce((s, a) => s + BigInt(a.netShareStroops), 0n);

  const usdcBalance = wallet ? await getChain().getBalance(wallet.address, "USDC") : 0n;
  const unrealized = estimatedValue - invested;

  const txs = wallet
    ? await prisma.stellarTransaction.findMany({
        where: { OR: [{ fromId: wallet.address }, { toId: wallet.address }] },
        orderBy: { createdAt: "desc" },
        take: 8,
      })
    : [];

  const needsKyc = user.kycStatus !== "APPROVED";
  const noWallet = !wallet;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Welcome back, {user.name?.split(" ")[0]}
          </h1>
          <p className="text-sm text-zinc-600">Portfolio summary and alerts</p>
        </div>
        <Link
          href="/properties"
          className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Explore offerings
        </Link>
      </div>

      {(needsKyc || noWallet) && (
        <div className="mb-6 space-y-2">
          {needsKyc ? (
            <Link
              href="/app/verification"
              className="block rounded-lg bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800 ring-1 ring-inset ring-amber-600/20 hover:bg-amber-100"
            >
              ⚠ Complete identity verification to unlock investing.
            </Link>
          ) : null}
          {noWallet ? (
            <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800 ring-1 ring-inset ring-amber-600/20">
              ⚠ No settlement wallet connected. Re-register or contact support.
            </p>
          ) : null}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Invested capital" value={formatUsdc(invested)} />
        <Stat
          label="Current estimated value"
          value={formatUsdc(estimatedValue)}
          hint="Estimated at latest unit price"
        />
        <Stat label="Net income received" value={formatUsdc(incomeReceived)} />
        <Stat
          label="Accrued distribution"
          value={formatUsdc(accrued)}
          hint={accrued > 0n ? "Pending claim" : undefined}
        />
        <Stat
          label="Unrealized gain/loss"
          value={
            <span className={unrealized >= 0n ? "text-emerald-700" : "text-red-600"}>
              {unrealized >= 0n ? "+" : "−"}{formatUsdc(unrealized < 0n ? -unrealized : unrealized)}
            </span>
          }
          hint="Estimated — not realized"
        />
        <Stat
          label="Portfolio income yield"
          value={invested > 0n ? formatPct((Number(incomeReceived) / Number(invested)) * 100) : "—"}
          hint="Received income ÷ invested capital"
        />
        <Stat
          label="USDC available"
          value={formatUsdc(usdcBalance)}
          hint="Settlement wallet · Stellar testnet"
        />
        <Stat label="Properties held" value={formatInt(holdings.length)} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Holdings"
            subtitle="Estimated values distinguish reported vs. settled data"
            action={
              <Link href="/app/portfolio" className="text-sm font-medium text-emerald-700 hover:underline">
                View all
              </Link>
            }
          />
          <CardBody>
            {holdings.length === 0 ? (
              <EmptyState
                title="No holdings yet"
                body="Invest in an open offering to see your tokens here."
                action={
                  <Link href="/properties" className="text-sm font-semibold text-emerald-700 hover:underline">
                    Browse offerings →
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-zinc-100">
                {holdings.map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-medium text-zinc-900">{h.property.name}</p>
                      <p className="text-xs text-zinc-500">
                        {formatInt(h.units)} units · cost basis {formatUsdc(h.costBasisStroops)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-zinc-900">
                        {formatUsdc(BigInt(h.units) * BigInt(h.property.unitPriceStroops))}
                      </p>
                      <p className="text-xs text-zinc-500">est. value</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Recent wallet activity"
            subtitle="Stellar ledger (testnet) — every action has a receipt hash"
          />
          <CardBody>
            {txs.length === 0 ? (
              <EmptyState title="No activity yet" body="Deposits, purchases, and claims will appear here." />
            ) : (
              <ul className="divide-y divide-zinc-100">
                {txs.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-900">
                        {t.memo ?? t.type.replaceAll("_", " ")}
                      </p>
                      <p className="font-mono text-xs text-zinc-400">
                        {t.ledgerSeq ? `#${t.ledgerSeq} · ` : ""}
                        {t.hash.slice(0, 24)}…
                      </p>
                    </div>
                    <div className="text-right">
                      {t.amountStroops ? (
                        <p className="text-sm font-semibold text-zinc-900">
                          {formatUsdc(t.amountStroops)} {t.assetCode}
                        </p>
                      ) : null}
                      <p className="text-xs text-zinc-500">{formatDateTime(t.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
