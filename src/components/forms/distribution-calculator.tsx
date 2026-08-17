"use client";

import { useActionState, useState } from "react";
import { createDistributionAction, type DistributionState } from "@/actions/distribution";
import {
  Button,
  ErrorNote,
  Field,
  Input,
  SuccessNote,
  Table,
  Td,
  Th,
} from "@/components/ui";
import {
  formatUsdc,
  formatUsdcPrecise,
  parseUsdcToStroops,
} from "@/lib/money";

export type CalculatorHolder = { id: string; email: string; units: number };

/**
 * Sponsor distribution calculator.
 *
 * Live preview of the payout schedule before a period is created, so sponsors
 * can see the net distributable amount, the per-unit rate, and exactly what
 * each holder will receive — with every number derived from the inputs
 * (gross income − expenses − reserves) and the outstanding unit count.
 */
export function DistributionCalculator({
  propertyId,
  totalUnits,
  holders,
}: {
  propertyId: string;
  totalUnits: number;
  holders: CalculatorHolder[];
}) {
  const [state, action, pending] = useActionState<DistributionState, FormData>(
    createDistributionAction.bind(null, propertyId),
    {}
  );
  const [label, setLabel] = useState("");
  const [gross, setGross] = useState("");
  const [expenses, setExpenses] = useState("");
  const [reserves, setReserves] = useState("");

  // --- Live calculation (mirrors the server action's stroop math) -----------
  let net: bigint | null = null;
  let invalidAmount = false;
  try {
    const g = gross.trim() ? parseUsdcToStroops(gross) : null;
    const e = expenses.trim() ? parseUsdcToStroops(expenses) : null;
    const r = reserves.trim() ? parseUsdcToStroops(reserves) : null;
    if (g !== null && e !== null && r !== null) net = g - e - r;
  } catch {
    invalidAmount = true;
  }

  const ready = net !== null && net > 0n && totalUnits > 0;
  const perUnit = ready && net !== null ? net / BigInt(totalUnits) : null;
  const rows =
    ready && net !== null
      ? holders.map((h) => ({
          ...h,
          share: (net! * BigInt(h.units)) / BigInt(totalUnits),
          pct: (h.units / totalUnits) * 100,
        }))
      : [];
  const shareSum = rows.reduce((s, r) => s + r.share, 0n);
  const dust = ready && net !== null && shareSum < net ? net - shareSum : null;

  const canSubmit = !pending && net !== null && net > 0n && totalUnits > 0;

  return (
    <div>
      <form action={action} className="space-y-4">
        {state.error ? <ErrorNote>{state.error}</ErrorNote> : null}
        {state.ok && state.message ? <SuccessNote>{state.message}</SuccessNote> : null}
        <Field label="Period label">
          <Input
            name="label"
            placeholder="e.g. Q3 2026 — monthly income"
            required
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Gross rental income (USD)">
            <Input
              name="grossIncome"
              placeholder="25000"
              required
              inputMode="decimal"
              value={gross}
              onChange={(e) => setGross(e.target.value)}
            />
          </Field>
          <Field label="Operating expenses (USD)">
            <Input
              name="expenses"
              placeholder="8000"
              required
              inputMode="decimal"
              value={expenses}
              onChange={(e) => setExpenses(e.target.value)}
            />
          </Field>
          <Field label="Reserves (USD)">
            <Input
              name="reserves"
              placeholder="2000"
              required
              inputMode="decimal"
              value={reserves}
              onChange={(e) => setReserves(e.target.value)}
            />
          </Field>
        </div>
        <Button type="submit" disabled={!canSubmit}>
          {pending ? "Creating…" : "Create distribution period"}
        </Button>
      </form>

      {/* --- Payout preview ---------------------------------------------------- */}
      <div className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          Payout preview
        </p>
        {net === null && !invalidAmount ? (
          <p className="mt-2 text-sm text-zinc-500">
            Enter gross income, expenses, and reserves to preview the payout schedule.
          </p>
        ) : invalidAmount ? (
          <p className="mt-2 text-sm text-red-600">
            One of the amounts is not a valid USDC value.
          </p>
        ) : net !== null && net <= 0n ? (
          <p className="mt-2 text-sm text-amber-700">
            Net distributable must be positive — current net is{" "}
            <span className="font-semibold">{formatUsdc(net)}</span> after expenses and
            reserves.
          </p>
        ) : totalUnits === 0 ? (
          <p className="mt-2 text-sm text-amber-700">
            No units are outstanding yet, so there is nobody to pay. Investors must hold
            units before the period can be funded.
          </p>
        ) : (
          <div className="mt-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <PreviewStat
                label="Net distributable"
                value={net !== null ? formatUsdc(net) : "—"}
                hint="Gross − expenses − reserves"
              />
              <PreviewStat
                label="Payout per unit"
                value={perUnit !== null ? formatUsdcPrecise(perUnit) : "—"}
                hint={`Over ${totalUnits.toLocaleString("en-US")} units outstanding`}
              />
              <PreviewStat
                label="Payout ratio"
                value={grossRatio(gross, net)}
                hint="Share of gross income distributed"
              />
            </div>

            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Estimated payout schedule
            </p>
            {rows.length === 0 ? (
              <p className="mt-2 text-sm text-zinc-500">
                No holdings on this property yet. The schedule appears once investors
                subscribe.
              </p>
            ) : (
              <div className="mt-2 overflow-hidden rounded-lg border border-zinc-200 bg-white">
                <Table>
                  <thead>
                    <tr>
                      <Th>Investor</Th>
                      <Th>Units</Th>
                      <Th>Share of units</Th>
                      <Th>Estimated payout</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id} className="hover:bg-zinc-50">
                        <Td className="text-zinc-900">{r.email}</Td>
                        <Td>{r.units.toLocaleString("en-US")}</Td>
                        <Td>
                          {new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(
                            r.pct
                          )}
                          %
                        </Td>
                        <Td className="font-semibold text-zinc-900">
                          {formatUsdc(r.share)}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
            {dust !== null ? (
              <p className="mt-2 text-xs text-zinc-500">
                Shares are truncated to stroop precision —{" "}
                <span className="font-mono">{formatUsdcPrecise(dust)}</span> of rounding
                dust stays in the distributor.
              </p>
            ) : null}
            <p className="mt-2 text-xs text-zinc-500">
              Estimates only: actual payouts are computed from the on-chain snapshot when
              the period is funded and are subject to escrow balance.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function PreviewStat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-3">
      <p className="text-xs font-medium text-zinc-500">{label}</p>
      <p className="mt-0.5 text-lg font-semibold text-zinc-900">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-zinc-400">{hint}</p> : null}
    </div>
  );
}

function grossRatio(grossInput: string, net: bigint | null): string {
  if (!grossInput.trim() || net === null) return "—";
  try {
    const g = parseUsdcToStroops(grossInput);
    if (g <= 0n) return "—";
    const pct = (Number(net) / Number(g)) * 100;
    return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(pct)}%`;
  } catch {
    return "—";
  }
}
