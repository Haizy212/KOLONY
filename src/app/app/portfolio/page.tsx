import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatUsdc, formatInt, formatDate } from "@/lib/money";
import { Card, CardBody, CardHeader, EmptyState, SuccessNote, Table, Td, Th } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ invested?: string }>;
}) {
  const { invested } = await searchParams;
  const user = await requireUser();

  const holdings = await prisma.holding.findMany({
    where: { userId: user.id },
    include: { property: { include: { offering: true } } },
    orderBy: { createdAt: "desc" },
  });

  const totalCost = holdings.reduce((s, h) => s + BigInt(h.costBasisStroops), 0n);
  const totalValue = holdings.reduce(
    (s, h) => s + BigInt(h.units) * BigInt(h.property.unitPriceStroops),
    0n
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Portfolio</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Holdings, allocation, and estimated performance. Estimated values are
        marked as estimates — settled values come from on-chain records.
      </p>

      {invested === "1" ? (
        <div className="mt-4">
          <SuccessNote>
            Investment settled on the Stellar network (testnet). Property tokens
            were minted to your settlement wallet — view them below and track
            distributions in the app.
          </SuccessNote>
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Metric label="Total invested" value={formatUsdc(totalCost)} />
        <Metric label="Estimated value" value={formatUsdc(totalValue)} hint="At latest unit price" />
        <Metric
          label="Est. gain/loss"
          value={
            <span className={totalValue - totalCost >= 0n ? "text-emerald-700" : "text-red-600"}>
              {totalValue - totalCost >= 0n ? "+" : "−"}
              {formatUsdc(totalValue - totalCost >= 0n ? totalValue - totalCost : totalCost - totalValue)}
            </span>
          }
        />
      </div>

      <Card className="mt-6">
        <CardHeader title="Holdings" subtitle="Each holding links to its offering room" />
        <CardBody className="p-0">
          {holdings.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No holdings yet"
                body="Invest in an open offering to start building your portfolio."
                action={
                  <Link href="/properties" className="text-sm font-semibold text-emerald-700 hover:underline">
                    Browse offerings →
                  </Link>
                }
              />
            </div>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Property</Th>
                  <Th>Units</Th>
                  <Th>Cost basis</Th>
                  <Th>Unit price</Th>
                  <Th>Est. value</Th>
                  <Th>Acquired</Th>
                  <Th>Offering</Th>
                </tr>
              </thead>
              <tbody>
                {holdings.map((h) => (
                  <tr key={h.id} className="hover:bg-zinc-50">
                    <Td>
                      <Link
                        href={`/app/properties/${h.property.slug}`}
                        className="font-medium text-emerald-700 hover:underline"
                      >
                        {h.property.name}
                      </Link>
                    </Td>
                    <Td>{formatInt(h.units)}</Td>
                    <Td>{formatUsdc(h.costBasisStroops)}</Td>
                    <Td>{formatUsdc(h.property.unitPriceStroops)}</Td>
                    <Td className="font-semibold">
                      {formatUsdc(BigInt(h.units) * BigInt(h.property.unitPriceStroops))}
                    </Td>
                    <Td>{formatDate(h.createdAt)}</Td>
                    <Td>
                      <span className="text-xs text-zinc-500">
                        {h.property.offering?.distributionFrequency ?? "—"} distributions
                      </span>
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

function Metric({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-zinc-900">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-zinc-500">{hint}</p> : null}
    </div>
  );
}
