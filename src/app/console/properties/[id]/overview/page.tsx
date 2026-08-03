import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatUsdc, formatInt, formatDate } from "@/lib/money";
import {
  Card,
  CardBody,
  CardHeader,
  StatusBadge,
  Table,
  Td,
  Th,
} from "@/components/ui";
import { DistributionCalculator } from "@/components/forms/distribution-calculator";
import { PayoutSchedules } from "@/components/distribution-schedule";
import { FundButton } from "@/components/forms/action-buttons";

export const dynamic = "force-dynamic";

export default async function PropertyOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireRole("SPONSOR", "ADMIN");

  const property = await prisma.property.findUnique({
    where: { id },
    include: {
      offering: true,
      holdings: { include: { user: true } },
      distributionPeriods: {
        include: { allocations: { include: { user: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!property) notFound();

  const totalUnits = property.holdings.reduce((s, h) => s + h.units, 0);
  const pendingClaims = property.distributionPeriods
    .flatMap((p) => p.allocations)
    .filter((a) => a.claimStatus === "PENDING").length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link href="/console" className="text-sm font-medium text-emerald-700 hover:underline">
        ← Console
      </Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">{property.name}</h1>
          <StatusBadge status={property.status} />
        </div>
        <Link
          href={`/console/properties/${property.id}/governance`}
          className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
        >
          Governance →
        </Link>
      </div>
      <p className="mt-1 text-sm text-zinc-600">{property.location} · {property.propertyType}</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Raised" value={formatUsdc(property.raisedStroops)} hint={`of ${formatUsdc(property.targetRaiseStroops)} target`} />
        <Stat label="Tokens issued" value={formatInt(property.tokensIssued)} hint={`of ${formatInt(property.tokenSupply)} supply`} />
        <Stat label="Holders" value={formatInt(property.holdings.length)} hint={`${formatInt(totalUnits)} units distributed`} />
        <Stat label="Pending claims" value={formatInt(pendingClaims)} hint="Distribution allocations" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Distribution calculator"
            subtitle="Model the payout schedule before creating a period"
          />
          <CardBody>
            <DistributionCalculator
              propertyId={property.id}
              totalUnits={totalUnits}
              holders={property.holdings.map((h) => ({
                id: h.id,
                email: h.user.email,
                units: h.units,
              }))}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Investors" subtitle="Holdings and allocation records" />
          <CardBody className="p-0">
            {property.holdings.length === 0 ? (
              <div className="p-5 text-sm text-zinc-500">
                No investors yet. Share the offering page once approved.
              </div>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Investor</Th>
                    <Th>Units</Th>
                    <Th>Value</Th>
                  </tr>
                </thead>
                <tbody>
                  {property.holdings.map((h) => (
                    <tr key={h.id} className="hover:bg-zinc-50">
                      <Td className="text-zinc-900">{h.user.email}</Td>
                      <Td>{formatInt(h.units)}</Td>
                      <Td>{formatUsdc(BigInt(h.units) * BigInt(property.unitPriceStroops))}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </CardBody>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Payout schedules" subtitle="Per-holder allocation ledger for funded periods" />
        <CardBody>
          <PayoutSchedules periods={property.distributionPeriods} />
        </CardBody>
      </Card>

      <Card className="mt-6">
        <CardHeader title="Distribution periods" subtitle="Draft → approved → funded → paid" />
        <CardBody className="p-0">
          {property.distributionPeriods.length === 0 ? (
            <div className="p-5 text-sm text-zinc-500">
              No distribution periods yet. Use the form above to create one.
            </div>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Period</Th>
                  <Th>Gross income</Th>
                  <Th>Expenses</Th>
                  <Th>Reserves</Th>
                  <Th>Net</Th>
                  <Th>Status</Th>
                  <Th>Funded</Th>
                  <Th></Th>
                </tr>
              </thead>
              <tbody>
                {property.distributionPeriods.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50">
                    <Td className="text-zinc-900">{p.label}</Td>
                    <Td>{formatUsdc(p.grossIncomeStroops)}</Td>
                    <Td>{formatUsdc(p.expensesStroops)}</Td>
                    <Td>{formatUsdc(p.reservesStroops)}</Td>
                    <Td className="font-semibold">{formatUsdc(p.netDistributableStroops)}</Td>
                    <Td><StatusBadge status={p.status} /></Td>
                    <Td className="text-xs text-zinc-500">{p.fundedAt ? formatDate(p.fundedAt) : "—"}</Td>
                    <Td className="text-right">
                      {p.status === "APPROVED" ? <FundButton periodId={p.id} /> : p.txHash ? (
                        <span className="font-mono text-xs text-zinc-400">{p.txHash.slice(0, 20)}…</span>
                      ) : null}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-zinc-900">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-zinc-500">{hint}</p> : null}
    </div>
  );
}
