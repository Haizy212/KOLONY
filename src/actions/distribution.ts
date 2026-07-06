"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole, requireUser } from "@/lib/auth";
import {
  claimDistribution,
  fundDistribution,
  getContractAddresses,
  PLATFORM_ESCROW,
} from "@/lib/chain/contracts";
import { parseUsdcToStroops, toStroops } from "@/lib/money";
import { logAudit } from "@/lib/audit";

export type DistributionState = { error?: string; ok?: boolean; message?: string };

/** Sponsor: create a distribution period from operating income. */
export async function createDistributionAction(
  propertyId: string,
  _prev: DistributionState,
  formData: FormData
): Promise<DistributionState> {
  const user = await requireRole("SPONSOR", "ADMIN");
  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    include: { sponsor: true },
  });
  if (!property) return { error: "Property not found" };
  if (user.role === "SPONSOR" && property.sponsor?.userId !== user.id) {
    return { error: "You can only manage your own properties." };
  }

  const parsed = z
    .object({
      label: z.string().min(1, "Label is required"),
      grossIncome: z.string().min(1, "Gross income is required"),
      expenses: z.string().min(1, "Expenses are required"),
      reserves: z.string().min(1, "Reserves are required"),
    })
    .safeParse({
      label: formData.get("label"),
      grossIncome: formData.get("grossIncome"),
      expenses: formData.get("expenses"),
      reserves: formData.get("reserves"),
    });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  try {
    const gross = parseUsdcToStroops(parsed.data.grossIncome);
    const expenses = parseUsdcToStroops(parsed.data.expenses);
    const reserves = parseUsdcToStroops(parsed.data.reserves);
    const net = gross - expenses - reserves;
    if (net <= 0n) return { error: "Net distributable amount must be positive." };

    const period = await prisma.distributionPeriod.create({
      data: {
        propertyId,
        label: parsed.data.label,
        grossIncomeStroops: gross.toString(),
        expensesStroops: expenses.toString(),
        reservesStroops: reserves.toString(),
        netDistributableStroops: net.toString(),
        status: "APPROVED",
      },
    });

    await logAudit(user.id, user.email, "distribution.created", "DistributionPeriod", period.id, {
      netStroops: net.toString(),
    });
    revalidatePath(`/console/properties/${propertyId}/overview`);
    revalidatePath(`/app/distributions`);
    return { ok: true, message: "Distribution period created." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Invalid amounts" };
  }
}

/** Sponsor: fund the distribution on-chain and snapshot eligible holders. */
export async function fundDistributionAction(
  periodId: string
): Promise<DistributionState> {
  const user = await requireRole("SPONSOR", "ADMIN");
  const period = await prisma.distributionPeriod.findUnique({
    where: { id: periodId },
    include: { property: { include: { holdings: true } } },
  });
  if (!period) return { error: "Distribution period not found" };
  if (period.status !== "APPROVED") return { error: "Period is not approved." };

  const contracts = await getContractAddresses(period.propertyId);
  if (!contracts) return { error: "Contracts not deployed." };

  const totalUnits = period.property.holdings.reduce((s, h) => s + h.units, 0);
  if (totalUnits === 0) return { error: "No eligible holders at snapshot." };

  const net = toStroops(period.netDistributableStroops);

  // Resolve each holder's settlement wallet for the on-chain payout.
  const wallets = new Map<string, string>();
  for (const h of period.property.holdings) {
    const wallet = await prisma.wallet.findFirst({ where: { userId: h.userId, isDefault: true } });
    if (wallet) wallets.set(h.id, wallet.address);
  }
  const allocations = period.property.holdings.map((h) => {
    const share = (net * BigInt(h.units)) / BigInt(totalUnits);
    return {
      holdingId: h.id,
      userId: h.userId,
      units: h.units,
      shareStroops: share,
    };
  });

  try {
    const result = await fundDistribution(contracts.distributor, {
      funder: PLATFORM_ESCROW,
      label: period.label,
      amountStroops: net,
      allocations: allocations.map((a) => ({
        id: `${period.id}:${a.holdingId}`,
        investor: wallets.get(a.holdingId) ?? "",
        amountStroops: a.shareStroops.toString(),
      })),
    });

    for (const a of allocations) {
      await prisma.distributionAllocation.create({
        data: {
          periodId: period.id,
          userId: a.userId,
          holdingId: a.holdingId,
          eligibleUnits: a.units,
          grossShareStroops: a.shareStroops.toString(),
          netShareStroops: a.shareStroops.toString(),
          claimStatus: "PENDING",
        },
      });
    }

    await prisma.distributionPeriod.update({
      where: { id: period.id },
      data: {
        status: "FUNDED",
        fundedAt: new Date(),
        snapshotUnits: totalUnits,
        txHash: result.hash,
      },
    });

    await logAudit(user.id, user.email, "distribution.funded", "DistributionPeriod", period.id, {
      netStroops: net.toString(),
      holders: allocations.length,
      txHash: result.hash,
    });
    revalidatePath(`/console/properties/${period.propertyId}/overview`);
    revalidatePath(`/app/distributions`);
    return { ok: true, message: `Distribution funded (${allocations.length} holders).` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Funding failed." };
  }
}

/** Investor: claim their share of a funded distribution. */
export async function claimDistributionAction(
  allocationId: string
): Promise<DistributionState> {
  const user = await requireUser();
  const allocation = await prisma.distributionAllocation.findUnique({
    where: { id: allocationId },
    include: { period: true },
  });
  if (!allocation) return { error: "Allocation not found" };
  if (allocation.userId !== user.id) return { error: "Not your allocation" };
  if (allocation.claimStatus !== "PENDING") return { error: "Already claimed" };

  const contracts = await getContractAddresses(allocation.period.propertyId);
  if (!contracts) return { error: "Contracts not deployed." };

  const wallet = await prisma.wallet.findFirst({
    where: { userId: user.id, isDefault: true },
  });
  if (!wallet) return { error: "No settlement wallet." };

  try {
    const result = await claimDistribution(contracts.distributor, {
      allocationId: `${allocation.periodId}:${allocation.holdingId}`,
    });
    await prisma.distributionAllocation.update({
      where: { id: allocation.id },
      data: { claimStatus: "CLAIMED", txHash: result.hash, claimedAt: new Date() },
    });
    await logAudit(user.id, user.email, "distribution.claimed", "DistributionAllocation", allocation.id, {
      txHash: result.hash,
    });
    revalidatePath("/app/distributions");
    revalidatePath("/app/overview");
    return { ok: true, message: "Distribution claimed to your wallet." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Claim failed." };
  }
}
