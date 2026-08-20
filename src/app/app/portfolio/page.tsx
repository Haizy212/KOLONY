import Link from "next/link";
import { requireUser, shortAddress } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatUsdc, formatInt, formatDate, formatDateTime } from "@/lib/money";
import { PLATFORM_ESCROW } from "@/lib/chain/contracts";
import { Card, CardBody, CardHeader, EmptyState, SuccessNote, StatusBadge, Table, Td, Th } from "@/components/ui";
import { CopyButton } from "@/components/copy-button";

export const dynamic = "force-dynamic";

export default async function PortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ invested?: string }>;
}) {
  const { invested } = await searchParams;
  const user = await requireUser();

  // Receipt data for the most recent settlement (shown right after investing).
  const wallet = await prisma.wallet.findFirst({ where: { userId: user.id, isDefault: true } });
  const latestOrder =
    invested === "1"
      ? await prisma.investmentOrder.findFirst({
          where: { userId: user.id },
          include: { property: true },
          orderBy: { createdAt: "desc" },
        })
      : null;
  const issuanceTx = latestOrder?.txHash
    ? await prisma.stellarTransaction.findUnique({ where: { hash: latestOrder.txHash } })
    : null;
  const paymentTx = wallet
    ? await prisma.stellarTransaction.findFirst({
        where: { fromId: wallet.address, toId: PLATFORM_ESCROW, type: "TRANSFER" },
        orderBy: { createdAt: "desc" },
      })
    : null;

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

      {invested === "1" && latestOrder ? (
        <InvestmentReceipt order={latestOrder} paymentTx={paymentTx} issuanceTx={issuanceTx} />
      ) : invested === "1" ? (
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

function InvestmentReceipt({
  order,
  paymentTx,
  issuanceTx,
}: {
  order: {
    id: string;
    units: number;
    unitPriceStroops: string;
    grossStroops: string;
    feesStroops: string;
    netStroops: string;
    memo: string | null;
    property: { name: string; slug: string };
  };
  paymentTx: ReceiptTx | null;
  issuanceTx: ReceiptTx | null;
}) {
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 bg-emerald-50/60 px-5 py-4">
        <div>
          <p className="font-semibold text-emerald-800">
            ✓ Investment settled on the Stellar network (testnet)
          </p>
          <p className="mt-0.5 text-xs text-zinc-600">
            Property tokens were minted to your settlement wallet — receipt recorded
            on the mock Stellar ledger.
          </p>
        </div>
        <StatusBadge status={paymentTx?.status ?? "CONFIRMED"} />
      </div>

      {/* Order summary */}
      <div className="border-b border-zinc-100 px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          Order summary
        </p>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-zinc-500">Property</dt>
            <dd className="font-medium text-zinc-900">
              <Link href={`/app/properties/${order.property.slug}`} className="text-emerald-700 hover:underline">
                {order.property.name}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500">Units</dt>
            <dd className="font-medium text-zinc-900">
              {formatInt(order.units)} @ {formatUsdc(order.unitPriceStroops)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500">Gross</dt>
            <dd className="font-medium text-zinc-900">{formatUsdc(order.grossStroops)}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500">Platform fee (1%)</dt>
            <dd className="font-medium text-zinc-900">{formatUsdc(order.feesStroops)}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500">Total paid</dt>
            <dd className="font-semibold text-zinc-900">{formatUsdc(order.netStroops)}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500">Order ID</dt>
            <dd className="flex items-center gap-2">
              <span className="font-mono text-xs text-zinc-600">{order.id.slice(0, 18)}…</span>
              <CopyButton value={order.id} label="Copy" />
            </dd>
          </div>
        </dl>
      </div>

      {/* Ledger entries */}
      <div className="space-y-3 px-5 py-4">
        {paymentTx ? (
          <LedgerEntry
            title="USDC payment to escrow"
            tx={paymentTx}
            extra={
              <div>
                <dt className="text-xs text-zinc-500">From → To</dt>
                <dd className="font-mono text-xs text-zinc-700">
                  {shortAddress(paymentTx.fromId ?? "")} → {shortAddress(paymentTx.toId ?? "")}
                </dd>
              </div>
            }
          />
        ) : null}
        {issuanceTx ? (
          <LedgerEntry
            title={`Token issuance — ${order.units} units to your wallet`}
            tx={issuanceTx}
            extra={
              <div>
                <dt className="text-xs text-zinc-500">Contract</dt>
                <dd className="font-mono text-xs text-zinc-700">
                  {shortAddress(issuanceTx.contractId ?? "")} · {issuanceTx.method}
                </dd>
              </div>
            }
          />
        ) : null}
        <p className="pt-1 text-xs text-zinc-500">
          Receipt mirrors the mock Stellar ledger. When the platform moves to a real
          Stellar testnet, these hashes will resolve on Stellar Expert.
        </p>
      </div>
    </div>
  );
}

type ReceiptTx = {
  hash: string;
  status: string;
  ledgerSeq: number | null;
  createdAt: Date;
  type: string;
  assetCode: string | null;
  amountStroops: string | null;
  memo: string | null;
  fromId: string | null;
  toId: string | null;
  contractId: string | null;
  method: string | null;
};

function LedgerEntry({
  title,
  tx,
  extra,
}: {
  title: string;
  tx: ReceiptTx;
  extra?: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-100 bg-zinc-50 px-4 py-2">
        <p className="text-sm font-semibold text-zinc-900">{title}</p>
        <StatusBadge status={tx.status} />
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 px-4 py-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-zinc-500">Ledger</dt>
          <dd className="font-mono font-medium text-zinc-900">#{tx.ledgerSeq ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-zinc-500">Time</dt>
          <dd className="text-zinc-700">{formatDateTime(tx.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-xs text-zinc-500">Operation</dt>
          <dd className="text-zinc-700">{tx.type.replaceAll("_", " ")}</dd>
        </div>
        {tx.assetCode ? (
          <div>
            <dt className="text-xs text-zinc-500">Asset</dt>
            <dd className="font-medium text-zinc-900">
              {tx.amountStroops ? `${formatUsdc(tx.amountStroops)} ${tx.assetCode}` : tx.assetCode}
            </dd>
          </div>
        ) : null}
        {extra}
        <div className="col-span-2 sm:col-span-3">
          <dt className="text-xs text-zinc-500">Transaction hash</dt>
          <dd className="mt-0.5 flex flex-wrap items-center gap-2">
            <span className="break-all font-mono text-xs text-zinc-700">{tx.hash}</span>
            <CopyButton value={tx.hash} label="Copy hash" />
          </dd>
        </div>
      </dl>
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
