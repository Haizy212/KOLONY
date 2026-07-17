"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { deployContracts, getContractAddresses } from "@/lib/chain/contracts";
import { parseUsdcToStroops } from "@/lib/money";
import { logAudit } from "@/lib/audit";
import { slugify } from "@/lib/slug";

export type OfferingState = { error?: string; ok?: boolean; message?: string };

const createSchema = z.object({
  name: z.string().min(3, "Property name is required"),
  location: z.string().min(2, "Location is required"),
  propertyType: z.string().min(2, "Property type is required"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  targetRaise: z.string().min(1, "Target raise is required"),
  unitPrice: z.string().min(1, "Unit price is required"),
  minInvestment: z.string().min(1, "Minimum investment is required"),
  tokenSupply: z.coerce.number().int().positive("Token supply must be positive"),
  projectedYield: z.string().optional(),
  occupancy: z.string().optional(),
  holdPeriod: z.string().optional(),
});

/** Sponsor: create a property + offering and submit for admin review. */
export async function createOfferingAction(
  _prev: OfferingState,
  formData: FormData
): Promise<OfferingState> {
  const user = await requireRole("SPONSOR", "ADMIN");
  const parsed = createSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const data = parsed.data;

  try {
    const sponsor = user.role === "SPONSOR"
      ? await prisma.sponsor.findFirst({ where: { userId: user.id } })
      : await prisma.sponsor.findFirst();
    if (!sponsor) return { error: "No sponsor profile linked to your account." };

    const baseSlug = slugify(data.name);
    const slug = await uniqueSlug(baseSlug);

    const property = await prisma.property.create({
      data: {
        slug,
        name: data.name,
        location: data.location,
        propertyType: data.propertyType,
        description: data.description,
        status: "UNDER_REVIEW",
        targetRaiseStroops: parseUsdcToStroops(data.targetRaise).toString(),
        raisedStroops: "0",
        minInvestmentStroops: parseUsdcToStroops(data.minInvestment).toString(),
        unitPriceStroops: parseUsdcToStroops(data.unitPrice).toString(),
        tokenSupply: data.tokenSupply,
        projectedYieldPct: data.projectedYield || null,
        occupancyPct: data.occupancy || null,
        holdPeriodYears: data.holdPeriod || null,
        riskLabel: "TBD",
        liquidityNote: "Transfers restricted to eligible investors; no guaranteed liquidity.",
        sponsorId: sponsor.id,
      },
    });

    await prisma.offering.create({
      data: {
        propertyId: property.id,
        status: "UNDER_REVIEW",
        version: 1,
        eligibleJurisdictions: ["US"],
        distributionFrequency: "QUARTERLY",
        lockupMonths: 6,
        transferRestrictions: "Transfers require eligibility checks on both parties.",
      },
    });

    await deployContracts({
      propertyId: property.id,
      propertySlug: slug,
      propertyName: data.name,
      unitPriceStroops: parseUsdcToStroops(data.unitPrice).toString(),
      capacityUnits: data.tokenSupply,
    });

    await logAudit(user.id, user.email, "offering.submitted", "Property", property.id, {
      name: data.name,
      targetRaiseStroops: parseUsdcToStroops(data.targetRaise).toString(),
    });
    revalidatePath("/console");
    revalidatePath("/admin/offerings");
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to create offering." };
  }

  redirect("/console");
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = base;
  let i = 2;
  while (await prisma.property.findUnique({ where: { slug } })) {
    slug = `${base}-${i++}`;
  }
  return slug;
}

/** Admin: approve an offering, opening it for investment. */
export async function approveOfferingAction(propertyId: string): Promise<OfferingState> {
  const user = await requireRole("ADMIN");
  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    include: { offering: true },
  });
  if (!property || !property.offering) return { error: "Offering not found" };

  const contracts = await getContractAddresses(propertyId);
  if (!contracts) return { error: "Contracts not deployed." };

  // Open the offering on-chain.
  const offeringRow = await prisma.contractState.findUniqueOrThrow({
    where: { address: contracts.offering },
  });
  await prisma.contractState.update({
    where: { address: contracts.offering },
    data: { state: { ...(offeringRow.state as object), status: "OPEN" } },
  });

  await prisma.offering.update({
    where: { propertyId },
    data: {
      status: "OPEN",
      version: { increment: 1 },
      subscriptionOpenAt: new Date(),
    },
  });
  await prisma.property.update({ where: { id: propertyId }, data: { status: "OPEN" } });

  await logAudit(user.id, user.email, "offering.approved", "Property", propertyId, {});
  revalidatePath("/admin/offerings");
  revalidatePath("/properties");
  revalidatePath(`/properties/${property.slug}`);
  return { ok: true, message: "Offering approved and opened." };
}

/** Admin: send an offering back to draft. */
export async function rejectOfferingAction(propertyId: string): Promise<OfferingState> {
  const user = await requireRole("ADMIN");
  await prisma.offering.update({ where: { propertyId }, data: { status: "DRAFT" } });
  await prisma.property.update({ where: { id: propertyId }, data: { status: "DRAFT" } });
  await logAudit(user.id, user.email, "offering.rejected", "Property", propertyId, {});
  revalidatePath("/admin/offerings");
  revalidatePath("/properties");
  return { ok: true, message: "Offering sent back to draft." };
}
