import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatUsdc, formatPct, formatDate } from "@/lib/money";
import { StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata = { title: "Properties" };

export default async function PropertiesPage() {
  const properties = await prisma.property.findMany({
    where: { status: { in: ["OPEN", "UNDER_REVIEW", "FULLY_FUNDED", "OPERATING"] } },
    include: {
      offering: true,
      sponsor: true,
      distributionPeriods: { orderBy: { fundedAt: "desc" } },
    },
    orderBy: { createdAt: "asc" },
  });

  // Per-card distribution stats — only periods actually paid on-chain.
  const cardStats = properties.map((p) => {
    const paid = p.distributionPeriods.filter(
      (x) => x.status === "FUNDED" || x.status === "PAID"
    );
    const total = paid.reduce((s, x) => s + BigInt(x.netDistributableStroops), 0n);
    const realizedPct =
      paid.length > 0 && p.raisedStroops !== "0"
        ? (Number(total) / Number(p.raisedStroops)) * 100
        : null;
    return { paid, total, realizedPct };
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Property marketplace</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Browse eligible offerings. All projections are labeled as projections — review the
          assumptions before investing. Realized yield is on-chain distributions divided by
          capital raised (not annualized).
        </p>
      </div>

      {properties.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-10 text-center text-sm text-zinc-500">
          No offerings are live yet. Check back soon.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {properties.map((p, i) => {
            const pct = p.targetRaiseStroops ? (Number(p.raisedStroops) / Number(p.targetRaiseStroops)) * 100 : 0;
            const { paid, total, realizedPct } = cardStats[i];
            return (
              <Link
                key={p.id}
                href={`/properties/${p.slug}`}
                className="group flex flex-col rounded-xl border border-zinc-200 bg-white shadow-sm transition hover:border-emerald-300 hover:shadow"
              >
                <div className="flex-1 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-semibold text-zinc-900 group-hover:text-emerald-800">
                        {p.name}
                      </h2>
                      <p className="text-sm text-zinc-500">{p.location}</p>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
                    <div>
                      <p className="text-xs text-zinc-500">Property type</p>
                      <p className="font-medium text-zinc-900">{p.propertyType}</p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500">Projected yield</p>
                      <p className="font-medium text-zinc-900">{formatPct(p.projectedYieldPct)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500">Min investment</p>
                      <p className="font-medium text-zinc-900">{formatUsdc(p.minInvestmentStroops)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500">Unit price</p>
                      <p className="font-medium text-zinc-900">{formatUsdc(p.unitPriceStroops)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500">Occupancy</p>
                      <p className="font-medium text-zinc-900">{formatPct(p.occupancyPct)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500">Realized yield</p>
                      <p className="font-medium text-zinc-900">
                        {realizedPct !== null
                          ? `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(realizedPct)}%`
                          : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500">Hold period</p>
                      <p className="font-medium text-zinc-900">
                        {p.holdPeriodYears ? `${p.holdPeriodYears} yrs` : "—"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-zinc-500">
                      <span>
                        Raised {formatUsdc(p.raisedStroops)} of {formatUsdc(p.targetRaiseStroops)}
                      </span>
                      <span>{Math.round(pct)}%</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                      <div
                        className="h-full rounded-full bg-emerald-600"
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>

                  {paid.length > 0 ? (
                    <div className="mt-3 flex items-center justify-between rounded-lg bg-emerald-50/60 px-3 py-2 text-xs ring-1 ring-inset ring-emerald-600/10">
                      <span className="text-zinc-600">Distributed to date</span>
                      <span className="font-semibold text-emerald-800">
                        {formatUsdc(total)} · {paid.length} period{paid.length > 1 ? "s" : ""} paid
                      </span>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-500">
                      <span>Distributions</span>
                      <span>None paid yet</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between border-t border-zinc-100 px-5 py-3 text-xs text-zinc-500">
                  <span>{p.sponsor?.name ?? "Sponsor TBD"}</span>
                  <span>Listed {formatDate(p.createdAt)}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
