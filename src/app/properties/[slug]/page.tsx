import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatUsdc, formatUsdcPrecise, formatPct, formatInt, formatDate } from "@/lib/money";
import { Card, CardBody, CardHeader, StatusBadge, Badge, Table, Td, Th } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PublicPropertyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const property = await prisma.property.findUnique({
    where: { slug },
    include: {
      offering: true,
      sponsor: true,
      distributionPeriods: { orderBy: { fundedAt: "desc" } },
    },
  });
  if (!property) notFound();

  // Distribution history = periods actually paid on-chain (never drafts or
  // approved-but-unfunded periods, to avoid implying money that didn't move).
  const paidPeriods = property.distributionPeriods.filter(
    (p) => p.status === "FUNDED" || p.status === "PAID"
  );
  const totalDistributed = paidPeriods.reduce(
    (sum, p) => sum + BigInt(p.netDistributableStroops),
    0n
  );

  const pct = property.targetRaiseStroops
    ? (Number(property.raisedStroops) / Number(property.targetRaiseStroops)) * 100
    : 0;

  const metrics = [
    { label: "Target raise", value: formatUsdc(property.targetRaiseStroops) },
    { label: "Raised", value: formatUsdc(property.raisedStroops) },
    { label: "Minimum investment", value: formatUsdc(property.minInvestmentStroops) },
    { label: "Unit price", value: formatUsdc(property.unitPriceStroops) },
    { label: "Token supply", value: formatInt(property.tokenSupply) },
    { label: "Tokens issued", value: formatInt(property.tokensIssued) },
    { label: "Projected yield", value: formatPct(property.projectedYieldPct) },
    { label: "Occupancy", value: formatPct(property.occupancyPct) },
    { label: "Hold period", value: property.holdPeriodYears ? `${property.holdPeriodYears} years` : "—" },
    { label: "Distribution", value: property.offering?.distributionFrequency ?? "—" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link href="/properties" className="text-sm font-medium text-emerald-700 hover:underline">
        ← All properties
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">{property.name}</h1>
            <StatusBadge status={property.status} />
          </div>
          <p className="mt-1 text-sm text-zinc-600">
            {property.location} · {property.propertyType} · {property.strategy}
          </p>
        </div>
        <Link
          href={property.offering?.status === "OPEN" ? "/register" : "#"}
          className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800"
        >
          {property.offering?.status === "OPEN" ? "Invest" : "Offering not open"}
        </Link>
      </div>

      {/* Progress */}
      <Card className="mt-6">
        <CardBody>
          <div className="flex items-center justify-between text-sm text-zinc-600">
            <span>
              Raised <span className="font-semibold text-zinc-900">{formatUsdc(property.raisedStroops)}</span>{" "}
              of {formatUsdc(property.targetRaiseStroops)}
            </span>
            <span>{Math.round(pct)}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100">
            <div
              className="h-full rounded-full bg-emerald-600"
              style={{ width: `${Math.min(100, pct)}%` }}
            />
          </div>
        </CardBody>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Overview" />
            <CardBody>
              <p className="text-sm leading-6 text-zinc-700">{property.description}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge className="bg-zinc-100 text-zinc-700 ring-zinc-500/20">
                  Risk: {property.riskLabel ?? "TBD"}
                </Badge>
                {property.offering?.lockupMonths ? (
                  <Badge className="bg-amber-50 text-amber-700 ring-amber-600/20">
                    {property.offering.lockupMonths}-month lockup
                  </Badge>
                ) : null}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Financials"
              subtitle="Projections are estimates — review assumptions before investing."
            />
            <CardBody>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                {metrics.map((m) => (
                  <div key={m.label}>
                    <dt className="text-xs uppercase tracking-wide text-zinc-500">{m.label}</dt>
                    <dd className="mt-0.5 font-semibold text-zinc-900">{m.value}</dd>
                  </div>
                ))}
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Distribution history"
              subtitle="Actual on-chain payouts to investors — verified, not projected"
            />
            <CardBody className="p-0">
              {paidPeriods.length === 0 ? (
                <div className="p-5 text-sm text-zinc-500">
                  No distributions paid yet. This property has not made an on-chain
                  payout since going live.
                </div>
              ) : (
                <>
                  <div className="grid gap-3 border-b border-zinc-100 px-5 py-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-zinc-500">
                        Total distributed
                      </p>
                      <p className="mt-0.5 text-xl font-semibold text-zinc-900">
                        {formatUsdc(totalDistributed)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wide text-zinc-500">
                        Periods paid
                      </p>
                      <p className="mt-0.5 text-xl font-semibold text-zinc-900">
                        {paidPeriods.length}
                      </p>
                    </div>
                  </div>
                  <Table>
                    <thead>
                      <tr>
                        <Th>Period</Th>
                        <Th>Paid</Th>
                        <Th>Amount</Th>
                        <Th>Per unit</Th>
                        <Th>Status</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {paidPeriods.map((p) => (
                        <tr key={p.id} className="hover:bg-zinc-50">
                          <Td className="text-zinc-900">{p.label}</Td>
                          <Td>{p.fundedAt ? formatDate(p.fundedAt) : "—"}</Td>
                          <Td className="font-semibold text-zinc-900">
                            {formatUsdc(p.netDistributableStroops)}
                          </Td>
                          <Td>
                            {p.snapshotUnits > 0
                              ? formatUsdcPrecise(
                                  BigInt(p.netDistributableStroops) / BigInt(p.snapshotUnits)
                                )
                              : "—"}
                          </Td>
                          <Td>
                            <StatusBadge status={p.status} />
                          </Td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                  <p className="px-5 py-3 text-xs text-zinc-500">
                    Per-unit rates are the funded amount divided by units outstanding at
                    snapshot. Individual allocation records are private to each investor.
                  </p>
                </>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Ownership & restrictions" />
            <CardBody className="space-y-3 text-sm text-zinc-700">
              <p>
                <span className="font-medium text-zinc-900">Eligible jurisdictions:</span>{" "}
                {(property.offering?.eligibleJurisdictions as string[] | null)?.join(", ") ?? "US"}.
              </p>
              <p>
                <span className="font-medium text-zinc-900">Transfer restrictions:</span>{" "}
                {property.offering?.transferRestrictions ?? "Transfers require eligibility checks."}
              </p>
              <p>
                <span className="font-medium text-zinc-900">Liquidity:</span>{" "}
                {property.liquidityNote ?? "No guaranteed liquidity."}
              </p>
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-inset ring-amber-600/20">
                Legal truth over token truth: the token records your economic
                interest; the offering documents, SPV agreement, and disclosures
                govern.
              </p>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Sponsor" />
            <CardBody>
              <p className="font-semibold text-zinc-900">{property.sponsor?.name ?? "—"}</p>
              <p className="text-sm text-zinc-600">{property.sponsor?.legalEntity}</p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Documents" />
            <CardBody className="space-y-2 text-sm">
              {[
                "Offering memorandum (sample)",
                "Risk disclosures",
                "Appraisal summary (sample)",
                "SPV operating agreement (sample)",
              ].map((d) => (
                <p key={d} className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2 ring-1 ring-inset ring-zinc-200">
                  <span className="text-zinc-700">{d}</span>
                  <span className="text-xs text-zinc-400">sample</span>
                </p>
              ))}
              <p className="text-xs text-zinc-500">
                Full due-diligence room is available to eligible, verified investors.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
