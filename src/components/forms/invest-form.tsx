"use client";

import { useActionState, useMemo, useState } from "react";
import { investAction, type InvestState } from "@/actions/investment";
import { Button, ErrorNote, Field, Input } from "@/components/ui";
import { formatUsdc } from "@/lib/money";

const PLATFORM_FEE_BPS = 100n; // 1.00%

export function InvestForm({
  propertyId,
  unitPriceStroops,
  minInvestmentStroops,
}: {
  propertyId: string;
  unitPriceStroops: string;
  minInvestmentStroops: string;
}) {
  const [state, action, pending] = useActionState<InvestState, FormData>(
    investAction.bind(null, propertyId),
    {}
  );
  const [units, setUnits] = useState("1");

  const quote = useMemo(() => {
    const n = Number(units);
    if (!Number.isInteger(n) || n <= 0) return null;
    const unitPrice = BigInt(unitPriceStroops);
    const gross = BigInt(n) * unitPrice;
    const fees = (gross * PLATFORM_FEE_BPS) / 10_000n;
    return { gross, fees, total: gross + fees };
  }, [units, unitPriceStroops]);

  return (
    <form action={action} className="space-y-4">
      {state.error ? <ErrorNote>{state.error}</ErrorNote> : null}
      <Field
        label="Number of units"
        hint={`Unit price ${formatUsdc(unitPriceStroops)} · Minimum investment ${formatUsdc(minInvestmentStroops)}`}
      >
        <Input
          type="number"
          name="units"
          min={1}
          value={units}
          onChange={(e) => setUnits(e.target.value)}
          required
        />
      </Field>

      {quote ? (
        <div className="space-y-1.5 rounded-lg bg-zinc-50 p-3 text-sm ring-1 ring-inset ring-zinc-200">
          <div className="flex justify-between text-zinc-600">
            <span>Gross investment ({Number(units).toLocaleString()} × {formatUsdc(unitPriceStroops)})</span>
            <span className="font-medium text-zinc-900">{formatUsdc(quote.gross)}</span>
          </div>
          <div className="flex justify-between text-zinc-600">
            <span>Platform fee (1.00%)</span>
            <span className="font-medium text-zinc-900">{formatUsdc(quote.fees)}</span>
          </div>
          <div className="flex justify-between border-t border-zinc-200 pt-1.5 font-semibold text-zinc-900">
            <span>Total from wallet</span>
            <span>{formatUsdc(quote.total)}</span>
          </div>
          <p className="pt-1 text-xs text-zinc-500">
            Reviewable quote — settles in testnet USDC. Holding and resale
            restrictions apply. Quote is not a guarantee of execution.
          </p>
        </div>
      ) : null}

      <Button type="submit" disabled={pending || !quote} className="w-full">
        {pending ? "Settling…" : "Review & invest"}
      </Button>
    </form>
  );
}
