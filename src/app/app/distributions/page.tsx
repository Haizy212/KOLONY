import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatUsdc, formatInt, formatDate } from "@/lib/money";
import {
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  StatusBadge,
  Table,
  Td,
  Th,
} from "@/components/ui";
import { ClaimButton } from "@/components/forms/action-buttons";

export const dynamic = "force-dynamic";

export default async function DistributionsPage() {
  const user = await requireUser();

  const allocations = await prisma.distributionAllocation.findMany({
    where: { userId: user.id },
    include: { period: { include: { property: true } } },
    orderBy: { createdAt: "desc" },
  });

  const received = allocations
    .filter((a) => a.claimStatus === "CLAIMED")
    .reduce((s, a) => s + BigInt(a.netShareStroops), 0n);
  const pending = allocations
    .filter((a) => a.claimStatus === "PENDING")
    .reduce((s, a) => s + BigInt(a.netShareStroops), 0n);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Distributions</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Income from your holdings, paid in USDC. Statements show the source of
        every number.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Summary label="Received to date" value={formatUsdc(received)} />
        <Summary label="Pending claim" value={formatUsdc(pending)} />
        <Summary label="Distributions received" value={formatInt(allocations.filter((a) => a.claimStatus === "CLAIMED").length)} />
      </div>

      <Card className="mt-6">
        <CardHeader title="Distribution statements" subtitle="Claimed income is credited to your settlement wallet" />
        <CardBody className="p-0">
          {allocations.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No distributions yet"
                body="When a sponsor funds a distribution period, your proportional share will appear here."
              />
            </div>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Property</Th>
                  <Th>Period</Th>
                  <Th>Eligible units</Th>
                  <Th>Net share</Th>
                  <Th>Status</Th>
                  <Th>Paid</Th>
                  <Th></Th>
                </tr>
              </thead>
              <tbody>
                {allocations.map((a) => (
                  <tr key={a.id} className="hover:bg-zinc-50">
                    <Td className="font-medium text-zinc-900">{a.period.property.name}</Td>
                    <Td>
                      <span className="text-zinc-700">{a.period.label}</span>
                      <span className="block text-xs text-zinc-400">
                        Gross {formatUsdc(a.period.grossIncomeStroops)} · Expenses{" "}
                        {formatUsdc(a.period.expensesStroops)}
                      </span>
                    </Td>
                    <Td>{formatInt(a.eligibleUnits)}</Td>
                    <Td className="font-semibold">{formatUsdc(a.netShareStroops)}</Td>
                    <Td>
                      <StatusBadge status={a.claimStatus} />
                    </Td>
                    <Td className="text-xs text-zinc-500">
                      {a.claimedAt ? formatDate(a.claimedAt) : a.period.fundedAt ? formatDate(a.period.fundedAt) : "—"}
                    </Td>
                    <Td className="text-right">
                      {a.claimStatus === "PENDING" ? <ClaimButton allocationId={a.id} /> : a.txHash ? (
                        <span className="font-mono text-xs text-zinc-400">{a.txHash.slice(0, 20)}…</span>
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

function Summary({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-zinc-900">{value}</p>
    </div>
  );
}
