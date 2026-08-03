import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChain } from "@/lib/chain";
import { getContractAddresses, getOfferingState, getDistributorState } from "@/lib/chain/contracts";
import { formatUsdc, formatInt, formatPct } from "@/lib/money";
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  StatusBadge,
} from "@/components/ui";
import { InvestForm } from "@/components/forms/invest-form";

export const dynamic = "force-dynamic";

export default async function InvestorPropertyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await requireUser();

  const property = await prisma.property.findUnique({
    where: { slug },
    include: { offering: true, sponsor: true, proposals: true, holdings: true },
  });
  if (!property) notFound();

  const wallet = await prisma.wallet.findFirst({ where: { userId: user.id, isDefault: true } });
  const usdcBalance = wallet ? await getChain().getBalance(wallet.address, "USDC") : 0n;
  const holding = property.holdings.find((h) => h.userId === user.id);

  const contracts = await getContractAddresses(property.id);
  const offeringState = contracts ? await getOfferingState(contracts.offering) : null;
  const distributorState = contracts ? await getDistributorState(contracts.distributor) : null;

  const eligible =
    user.kycStatus === "APPROVED" &&
    !!wallet &&
    property.offering?.status === "OPEN" &&
    offeringState?.status === "OPEN";

  const raisedPct = property.targetRaiseStroops
    ? (Number(property.raisedStroops) / Number(property.targetRaiseStroops)) * 100
    : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link href="/app/overview" className="text-sm font-medium text-emerald-700 hover:underline">
        ← Overview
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
        {holding ? (
          <div className="rounded-lg bg-emerald-50 px-4 py-2 text-sm ring-1 ring-inset ring-emerald-600/20">
            You hold <span className="font-semibold text-emerald-800">{formatInt(holding.units)}</span>{" "}
            units · {formatUsdc(BigInt(holding.units) * BigInt(property.unitPriceStroops))}
          </div>
        ) : null}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Left column: details */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Offering status" />
            <CardBody>
              <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                <div>
                  <p className="text-xs text-zinc-500">Raised</p>
                  <p className="font-semibold text-zinc-900">{formatUsdc(property.raisedStroops)}</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Target</p>
                  <p className="font-semibold text-zinc-900">{formatUsdc(property.targetRaiseStroops)}</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Subscribed</p>
                  <p className="font-semibold text-zinc-900">
                    {formatInt(offeringState?.subscribedUnits ?? property.tokensIssued)} /{" "}
                    {formatInt(property.tokenSupply)} units
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Unit price</p>
                  <p className="font-semibold text-zinc-900">{formatUsdc(property.unitPriceStroops)}</p>
                </div>
              </div>
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Funding progress</span>
                  <span>{Math.round(raisedPct)}%</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className="h-full rounded-full bg-emerald-600"
                    style={{ width: `${Math.min(100, raisedPct)}%` }}
                  />
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge className="bg-zinc-100 text-zinc-700 ring-zinc-500/20">
                  Yield target {formatPct(property.projectedYieldPct)}
                </Badge>
                <Badge className="bg-zinc-100 text-zinc-700 ring-zinc-500/20">
                  Occupancy {formatPct(property.occupancyPct)}
                </Badge>
                <Badge className="bg-zinc-100 text-zinc-700 ring-zinc-500/20">
                  Risk: {property.riskLabel ?? "TBD"}
                </Badge>
                <Badge className="bg-amber-50 text-amber-700 ring-amber-600/20">
                  {property.offering?.lockupMonths ?? 0}-month lockup
                </Badge>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Eligibility" subtitle="All checks must pass before settlement" />
            <CardBody className="space-y-2 text-sm">
              <EligRow
                label="Identity verification (KYC)"
                ok={user.kycStatus === "APPROVED"}
                detail={user.kycStatus === "APPROVED" ? "Approved" : user.kycStatus.replaceAll("_", " ")}
              />
              <EligRow
                label="Settlement wallet"
                ok={!!wallet}
                detail={wallet ? wallet.address.slice(0, 12) + "…" : "Missing"}
              />
              <EligRow
                label="Offering open"
                ok={property.offering?.status === "OPEN"}
                detail={property.offering?.status ?? "—"}
              />
              <EligRow
                label="On-chain offering open"
                ok={offeringState?.status === "OPEN"}
                detail={offeringState?.status ?? "—"}
              />
              <EligRow
                label="USDC balance"
                ok={usdcBalance > 0n}
                detail={formatUsdc(usdcBalance)}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Governance" subtitle="Proposals on this property" />
            <CardBody>
              {property.proposals.length === 0 ? (
                <EmptyState
                  title="No proposals"
                  body="Property decisions will be proposed and voted on here."
                />
              ) : (
                <ul className="divide-y divide-zinc-100">
                  {property.proposals.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                      <div>
                        <p className="font-medium text-zinc-900">{p.title}</p>
                        <p className="text-xs text-zinc-500">
                          {p.votesForStroops} for · {p.votesAgainstStroops} against
                        </p>
                      </div>
                      <StatusBadge status={p.status} />
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Right column: invest */}
        <div>
          <Card className="lg:sticky lg:top-20">
            <CardHeader
              title="Invest"
              subtitle={
                distributorState
                  ? `Distributor balance: ${formatUsdc(distributorState.remainingStroops)}`
                  : undefined
              }
            />
            <CardBody>
              {!eligible ? (
                <div className="space-y-3 text-sm text-zinc-600">
                  <p>You cannot invest yet.</p>
                  {user.kycStatus !== "APPROVED" ? (
                    <Link
                      href="/app/verification"
                      className="block rounded-lg bg-amber-50 px-3 py-2 text-amber-800 ring-1 ring-inset ring-amber-600/20 hover:bg-amber-100"
                    >
                      Complete verification first →
                    </Link>
                  ) : null}
                  {property.offering?.status !== "OPEN" ? (
                    <p className="rounded-lg bg-zinc-50 px-3 py-2 ring-1 ring-inset ring-zinc-200">
                      This offering is {property.offering?.status.replaceAll("_", " ").toLowerCase()}.
                    </p>
                  ) : null}
                  {usdcBalance <= 0n ? (
                    <p className="rounded-lg bg-zinc-50 px-3 py-2 ring-1 ring-inset ring-zinc-200">
                      Your wallet has no USDC. Fund it via the mock faucet.
                    </p>
                  ) : null}
                </div>
              ) : (
                <InvestForm
                  propertyId={property.id}
                  unitPriceStroops={property.unitPriceStroops}
                  minInvestmentStroops={property.minInvestmentStroops}
                />
              )}

              <div className="mt-4 space-y-1.5 border-t border-zinc-100 pt-3 text-xs text-zinc-500">
                <p>• Projections are estimates, not guarantees.</p>
                <p>• Lockup and transfer restrictions apply.</p>
              </div>

              <p className="mt-3 flex items-start gap-2 rounded-lg bg-[#7D00FF]/5 px-3 py-2 text-xs ring-1 ring-inset ring-[#7D00FF]/15">
                <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-[#7D00FF]" />
                <span>
                  <span className="font-semibold text-[#7D00FF]">Settlement on the Stellar network (testnet):</span>{" "}
                  <span className="text-zinc-600">
                    you pay in testnet USDC and receive tokenized units and distributions on-chain.
                  </span>
                </span>
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

function EligRow({ label, ok, detail }: { label: string; ok: boolean; detail: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-zinc-50 px-3 py-2 ring-1 ring-inset ring-zinc-200">
      <span className="flex items-center gap-2 text-zinc-700">
        <span className={ok ? "text-emerald-600" : "text-amber-500"}>{ok ? "✓" : "✕"}</span>
        {label}
      </span>
      <span className="text-xs font-medium text-zinc-500">{detail}</span>
    </div>
  );
}
