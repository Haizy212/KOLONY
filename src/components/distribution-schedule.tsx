import { StatusBadge, Table, Td, Th } from "@/components/ui";
import { formatDate, formatUsdc } from "@/lib/money";

type AllocationRow = {
  id: string;
  eligibleUnits: number;
  grossShareStroops: string;
  netShareStroops: string;
  claimStatus: string;
  claimedAt: Date | null;
  user: { email: string };
};

type PeriodWithAllocations = {
  id: string;
  label: string;
  netDistributableStroops: string;
  status: string;
  fundedAt: Date | null;
  allocations: AllocationRow[];
};

/**
 * Payout schedules — the per-holder allocation ledger for each distribution
 * period, with claim status. Mirrors what investors see in /app/distributions,
 * so every number on the sponsor side is traceable to the same on-chain record.
 */
export function PayoutSchedules({ periods }: { periods: PeriodWithAllocations[] }) {
  const funded = periods.filter((p) => p.allocations.length > 0);
  if (funded.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        No payout schedules yet. Fund a distribution period to snapshot holders and
        generate allocations.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {funded.map((p) => {
        const claimed = p.allocations.filter((a) => a.claimStatus === "CLAIMED").length;
        return (
          <div key={p.id} className="overflow-hidden rounded-lg border border-zinc-200">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 bg-zinc-50 px-4 py-2.5">
              <div>
                <p className="text-sm font-semibold text-zinc-900">{p.label}</p>
                <p className="text-xs text-zinc-500">
                  {p.allocations.length} allocation(s) · net{" "}
                  <span className="font-medium text-zinc-700">
                    {formatUsdc(p.netDistributableStroops)}
                  </span>
                  {p.fundedAt ? ` · funded ${formatDate(p.fundedAt)}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-500">
                  {claimed}/{p.allocations.length} claimed
                </span>
                <StatusBadge status={p.status} />
              </div>
            </div>
            <Table>
              <thead>
                <tr>
                  <Th>Investor</Th>
                  <Th>Eligible units</Th>
                  <Th>Gross share</Th>
                  <Th>Net share</Th>
                  <Th>Claim status</Th>
                  <Th>Claimed</Th>
                </tr>
              </thead>
              <tbody>
                {p.allocations.map((a) => (
                  <tr key={a.id} className="hover:bg-zinc-50">
                    <Td className="text-zinc-900">{a.user.email}</Td>
                    <Td>{a.eligibleUnits.toLocaleString("en-US")}</Td>
                    <Td>{formatUsdc(a.grossShareStroops)}</Td>
                    <Td className="font-semibold text-zinc-900">
                      {formatUsdc(a.netShareStroops)}
                    </Td>
                    <Td>
                      <StatusBadge status={a.claimStatus} />
                    </Td>
                    <Td className="text-xs text-zinc-500">
                      {a.claimedAt ? formatDate(a.claimedAt) : "—"}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        );
      })}
    </div>
  );
}
