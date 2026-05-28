/**
 * Money handling for the platform.
 *
 * All amounts are stored and computed as integer "stroops" — Stellar's native
 * precision, where 1 unit (e.g. 1 USDC) = 10^7 stroops. We never use floats for
 * money. Domain rows store stroops as strings; the chain layer uses BigInt.
 */

export const STROOPS_PER_UNIT = 10_000_000n;

export function toStroops(value: string | number | bigint): bigint {
  if (typeof value === "bigint") return value;
  const n = BigInt(value);
  if (n < 0n) throw new Error("negative amount");
  return n;
}

/** Parse a user-entered decimal string (e.g. "1,250.75" or "1250.75") into stroops. */
export function parseUsdcToStroops(input: string): bigint {
  const cleaned = input.replace(/[$,]/g, "").trim();
  if (!/^\d+(\.\d{1,7})?$/.test(cleaned)) {
    throw new Error(`Invalid amount: ${input}`);
  }
  const [whole, frac = ""] = cleaned.split(".");
  const fracPadded = frac.padEnd(7, "0");
  return BigInt(whole) * STROOPS_PER_UNIT + BigInt(fracPadded);
}

/** Convert stroops to a plain decimal string (no thousands separators). */
export function stroopsToDecimal(stroops: bigint | string): string {
  const s = toStroops(stroops);
  const sign = s < 0n ? "-" : "";
  const abs = s < 0n ? -s : s;
  const whole = abs / STROOPS_PER_UNIT;
  const frac = (abs % STROOPS_PER_UNIT).toString().padStart(7, "0");
  return `${sign}${whole}.${frac}`;
}

const usdFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format stroops as a USDC/USD amount, e.g. $1,250.75. */
export function formatUsdc(stroops: bigint | string): string {
  const s = toStroops(stroops);
  const whole = s / STROOPS_PER_UNIT;
  const frac = (s % STROOPS_PER_UNIT).toString().padStart(7, "0");
  const wholeFrac = Number(`${whole}.${frac.slice(0, 2)}`);
  return usdFmt.format(wholeFrac);
}

/** Format stroops as a plain number with thousands separators (no $), e.g. 1,250.75. */
export function formatNumber(stroops: bigint | string): string {
  const s = toStroops(stroops);
  const whole = s / STROOPS_PER_UNIT;
  const frac = (s % STROOPS_PER_UNIT).toString().padStart(7, "0");
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(`${whole}.${frac.slice(0, 2)}`));
}

/**
 * Format stroops with full stroop-level precision (up to 7 decimals), e.g. for
 * per-unit payout rates where a single unit can be worth fractions of a cent.
 * Always shows at least 2 decimals; trailing zeros beyond that are trimmed.
 */
export function formatUsdcPrecise(stroops: bigint | string): string {
  const s = toStroops(stroops);
  const [whole, frac] = stroopsToDecimal(s).split(".");
  const trimmed = frac.replace(/0+$/, "");
  const show = trimmed.length >= 2 ? trimmed : trimmed.padEnd(2, "0");
  return `$${new Intl.NumberFormat("en-US").format(Number(whole))}.${show}`;
}

export function formatPct(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  const n = typeof value === "number" ? value : Number(value);
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(n)}%`;
}

export function formatInt(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatDate(d: Date | null | undefined): string {
  if (!d) return "—";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(d: Date | null | undefined): string {
  if (!d) return "—";
  return d.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
