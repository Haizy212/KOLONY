"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { getChain } from "@/lib/chain";
import {
  getContractAddresses,
  getOfferingState,
  subscribeOffering,
  PLATFORM_ESCROW,
} from "@/lib/chain/contracts";
import { toStroops } from "@/lib/money";
import { logAudit } from "@/lib/audit";

const PLATFORM_FEE_BPS = 100n; // 1.00%

export type InvestState = { error?: string; ok?: boolean };

export async function investAction(
  propertyId: string,
  _prev: InvestState,
  formData: FormData
): Promise<InvestState> {
  const user = await requireUser();

  // --- Eligibility gate ----------------------------------------------------
  if (user.kycStatus !== "APPROVED") {
    return { error: "Complete identity verification before investing." };
  }
  const wallet = await prisma.wallet.findFirst({
    where: { userId: user.id, isDefault: true },
  });
  if (!wallet) {
    return { error: "Connect a settlement wallet before investing." };
  }

  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    include: { offering: true },
  });
  if (!property || !property.offering) return { error: "Offering not found" };
  if (property.offering.status !== "OPEN") {
    return { error: "This offering is not open for investment." };
  }

  const contracts = await getContractAddresses(propertyId);
  if (!contracts) return { error: "Offering contracts are not deployed." };
  const offeringState = await getOfferingState(contracts.offering);
  if (offeringState.status !== "OPEN") return { error: "Offering is not open on-chain." };

  // --- Quote ---------------------------------------------------------------
  const parsed = z
    .object({ units: z.coerce.number().int().positive("Enter a positive number of units") })
    .safeParse({ units: formData.get("units") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid units" };

  const units = parsed.data.units;
  const unitPrice = toStroops(offeringState.unitPriceStroops);
  const gross = BigInt(units) * unitPrice;
  const fees = (gross * PLATFORM_FEE_BPS) / 10_000n;
  const totalDebit = gross + fees;

  if (gross < toStroops(property.minInvestmentStroops)) {
    return { error: "Investment is below the offering minimum." };
  }

  const balance = await getChain().getBalance(wallet.address, "USDC");
  if (balance < totalDebit) {
    return { error: "Insufficient USDC balance in your settlement wallet." };
  }

  // --- Settlement -----------------------------------------------------------
  try {
    // 1. Pay USDC into platform escrow.
    await getChain().transfer(
      wallet.address,
      PLATFORM_ESCROW,
      "USDC",
      totalDebit,
      `Investment in ${property.name}: ${units} units`
    );

    // 2. Subscribe on the Offering contract → mints property tokens to wallet.
    const sub = await subscribeOffering(contracts.offering, {
      investor: wallet.address,
      units,
      memo: `Issuance: ${property.name}`,
    });

    // 3. Record the order + holding.
    const order = await prisma.investmentOrder.create({
      data: {
        userId: user.id,
        propertyId: property.id,
        units,
        unitPriceStroops: unitPrice.toString(),
        grossStroops: gross.toString(),
        feesStroops: fees.toString(),
        netStroops: (gross + fees).toString(),
        status: "SETTLED",
        txHash: sub.hash,
        memo: `Investment in ${property.name}`,
      },
    });

    const existing = await prisma.holding.findUnique({
      where: { userId_propertyId: { userId: user.id, propertyId: property.id } },
    });
    if (existing) {
      const newUnits = existing.units + units;
      const newCost = toStroops(existing.costBasisStroops) + gross;
      await prisma.holding.update({
        where: { id: existing.id },
        data: { units: newUnits, costBasisStroops: newCost.toString() },
      });
    } else {
      await prisma.holding.create({
        data: {
          userId: user.id,
          propertyId: property.id,
          units,
          costBasisStroops: gross.toString(),
        },
      });
    }

    // 4. Reflect the raise in the domain model.
    await prisma.property.update({
      where: { id: property.id },
      data: {
        raisedStroops: (toStroops(property.raisedStroops) + gross).toString(),
        tokensIssued: property.tokensIssued + units,
      },
    });

    await logAudit(user.id, user.email, "investment.settled", "InvestmentOrder", order.id, {
      propertyId: property.id,
      units,
      grossStroops: gross.toString(),
      txHash: sub.hash,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Settlement failed." };
  }

  redirect("/app/portfolio?invested=1");
}
