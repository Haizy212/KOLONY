import { PrismaClient, type OfferingStatus, type PropertyStatus, type Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { parseUsdcToStroops } from "../src/lib/money";
import { deployContracts, PLATFORM_ISSUER } from "../src/lib/chain/contracts";

const prisma = new PrismaClient();

async function upsertUser(input: {
  email: string;
  name: string;
  password: string;
  role: Role;
  kycStatus?: "NOT_STARTED" | "IN_REVIEW" | "APPROVED" | "REJECTED";
}) {
  const passwordHash = await bcrypt.hash(input.password, 10);
  return prisma.user.upsert({
    where: { email: input.email },
    create: {
      email: input.email,
      name: input.name,
      passwordHash,
      role: input.role,
      kycStatus: input.kycStatus ?? "NOT_STARTED",
    },
    update: { name: input.name, role: input.role, kycStatus: input.kycStatus ?? undefined },
  });
}

async function main() {
  console.log("Seeding KOLONY dev database…");

  // --- Platform accounts & assets -----------------------------------------
  await prisma.stellarAccount.upsert({
    where: { address: PLATFORM_ISSUER },
    create: { address: PLATFORM_ISSUER, name: "Platform USDC Issuer", kind: "PLATFORM" },
    update: {},
  });
  await prisma.stellarAccount.upsert({
    where: { address: "PLATFORM_ESCROW" },
    create: { address: "PLATFORM_ESCROW", name: "Platform Escrow / Treasury", kind: "ESCROW" },
    update: {},
  });
  await prisma.stellarAsset.upsert({
    where: { code: "USDC" },
    create: { code: "USDC", issuer: PLATFORM_ISSUER, name: "USD Coin (mock)" },
    update: {},
  });

  // --- Users ---------------------------------------------------------------
  await upsertUser({
    email: "admin@kolony.dev",
    name: "Admin",
    password: "password123",
    role: "ADMIN",
  });
  const sponsorUser = await upsertUser({
    email: "sponsor@kolony.dev",
    name: "Dana Rivera",
    password: "password123",
    role: "SPONSOR",
  });
  const investor = await upsertUser({
    email: "investor@kolony.dev",
    name: "Ari Chen",
    password: "password123",
    role: "INVESTOR",
    kycStatus: "APPROVED",
  });

  // --- Sponsor ---------------------------------------------------------------
  const sponsor = await prisma.sponsor.upsert({
    where: { id: "sponsor-meridian" },
    create: {
      id: "sponsor-meridian",
      name: "Meridian Capital Partners",
      legalEntity: "Meridian Capital Partners LLC",
      userId: sponsorUser.id,
    },
    update: { name: "Meridian Capital Partners", userId: sponsorUser.id },
  });

  // --- Properties -------------------------------------------------------------
  const usdc = (v: string) => parseUsdcToStroops(v).toString();

  const maple = await prisma.property.upsert({
    where: { slug: "maple-grove-apartments" },
    create: {
      slug: "maple-grove-apartments",
      name: "Maple Grove Apartments",
      description:
        "A stabilized 48-unit multifamily community in East Austin with a refreshed amenity package, strong rent collection, and a value-add capital plan. Investors receive quarterly distributions from net operating income.",
      location: "Austin, TX",
      propertyType: "Multifamily",
      strategy: "Value-add multifamily",
      heroImage: "/properties/maple-grove.jpg",
      status: "OPEN" as PropertyStatus,
      targetRaiseStroops: usdc("500000"),
      raisedStroops: usdc("0"),
      minInvestmentStroops: usdc("1000"),
      unitPriceStroops: usdc("100"),
      tokenSupply: 5000,
      projectedYieldPct: "7.2",
      occupancyPct: "94",
      holdPeriodYears: "7",
      riskLabel: "Moderate",
      liquidityNote:
        "No guaranteed liquidity. Transfers are restricted to eligible investors during quarterly windows.",
      sponsorId: sponsor.id,
    },
    update: {
      status: "OPEN" as PropertyStatus,
      sponsorId: sponsor.id,
      unitPriceStroops: usdc("100"),
      minInvestmentStroops: usdc("1000"),
    },
  });

  const harbor = await prisma.property.upsert({
    where: { slug: "harborline-industrial" },
    create: {
      slug: "harborline-industrial",
      name: "Harborline Industrial",
      description:
        "A 92,000 sq ft single-tenant light-industrial facility near the Port of Newark, leased to a national logistics operator with 6 years remaining on the lease.",
      location: "Newark, NJ",
      propertyType: "Industrial",
      strategy: "Core industrial",
      heroImage: "/properties/harborline.jpg",
      status: "UNDER_REVIEW" as PropertyStatus,
      targetRaiseStroops: usdc("750000"),
      raisedStroops: usdc("0"),
      minInvestmentStroops: usdc("5000"),
      unitPriceStroops: usdc("250"),
      tokenSupply: 3000,
      projectedYieldPct: "6.8",
      occupancyPct: "91",
      holdPeriodYears: "10",
      riskLabel: "Low-Moderate",
      liquidityNote: "Bulletin-board indications only; no executable secondary market at launch.",
      sponsorId: sponsor.id,
    },
    update: {
      status: "UNDER_REVIEW" as PropertyStatus,
      sponsorId: sponsor.id,
    },
  });

  // --- Contracts --------------------------------------------------------------
  const mapleContracts = await deployContracts({
    propertyId: maple.id,
    propertySlug: maple.slug,
    propertyName: maple.name,
    unitPriceStroops: maple.unitPriceStroops,
    capacityUnits: maple.tokenSupply,
  });
  await deployContracts({
    propertyId: harbor.id,
    propertySlug: harbor.slug,
    propertyName: harbor.name,
    unitPriceStroops: harbor.unitPriceStroops,
    capacityUnits: harbor.tokenSupply,
  });

  // Open the Maple Grove offering on-chain.
  await prisma.contractState.update({
    where: { address: mapleContracts.offering },
    data: { state: { ...(await prisma.contractState.findUniqueOrThrow({ where: { address: mapleContracts.offering } })).state as object, status: "OPEN" } },
  });

  // --- Offerings ----------------------------------------------------------------
  await prisma.offering.upsert({
    where: { propertyId: maple.id },
    create: {
      propertyId: maple.id,
      status: "OPEN" as OfferingStatus,
      version: 1,
      subscriptionOpenAt: new Date(),
      subscriptionCloseAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      eligibleJurisdictions: ["US", "CA"],
      distributionFrequency: "QUARTERLY",
      lockupMonths: 6,
      transferRestrictions:
        "Transfers require both parties to pass eligibility checks and occur only during quarterly windows.",
    },
    update: { status: "OPEN" as OfferingStatus },
  });
  await prisma.offering.upsert({
    where: { propertyId: harbor.id },
    create: {
      propertyId: harbor.id,
      status: "UNDER_REVIEW" as OfferingStatus,
      version: 1,
      eligibleJurisdictions: ["US"],
      distributionFrequency: "QUARTERLY",
      lockupMonths: 12,
      transferRestrictions: "Restricted secondary market; bulletin-board indications only.",
    },
    update: { status: "UNDER_REVIEW" as OfferingStatus },
  });

  // --- Demo investor wallet + USDC ------------------------------------------------
  await prisma.wallet.deleteMany({ where: { userId: investor.id } });
  const wallet = await prisma.wallet.create({
    data: {
      userId: investor.id,
      address: "GDEMOINVESTOR0000000000000000000000000000000000",
      label: "Settlement wallet",
      isDefault: true,
    },
  });
  await prisma.stellarAccount.upsert({
    where: { address: wallet.address },
    create: { address: wallet.address, name: "Demo Investor Wallet", kind: "USER" },
    update: {},
  });
  await prisma.balance.upsert({
    where: { accountId_assetCode: { accountId: (await prisma.stellarAccount.findUniqueOrThrow({ where: { address: wallet.address } })).id, assetCode: "USDC" } },
    create: { accountId: (await prisma.stellarAccount.findUniqueOrThrow({ where: { address: wallet.address } })).id, assetCode: "USDC", amountStroops: usdc("25000") },
    update: {},
  });

  console.log("Seeded:");
  console.log("  admin@kolony.dev / password123  (ADMIN)");
  console.log("  sponsor@kolony.dev / password123 (SPONSOR)");
  console.log("  investor@kolony.dev / password123 (INVESTOR, KYC approved, 25,000 USDC)");
  console.log(`  Maple Grove Apartments — OPEN (${mapleContracts.token})`);
  console.log(`  Harborline Industrial — UNDER_REVIEW`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
