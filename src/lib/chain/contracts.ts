import { prisma } from "@/lib/prisma";
import { getChain } from "@/lib/chain";
import { ensureContract } from "@/lib/chain/mock";
import type { ContractCallResult } from "@/lib/chain/provider";

/**
 * Typed access to the Soroban contracts backing each property.
 * The mock stores contract state in ContractState rows; the typed helpers below
 * mirror what a real Soroban client library would expose.
 */

export interface PropertyTokenState {
  assetCode: string;
  issuer: string;
  assetName?: string;
  supplyCap: string;
  totalSupply: string;
}

export interface OfferingContractState {
  status: string;
  propertyId: string;
  offeringLabel: string;
  unitPriceStroops: string;
  capacityUnits: number;
  subscribedUnits: number;
  raisedStroops: string;
  tokenAddress: string;
}

export interface DistributorState {
  status: string;
  remainingStroops: string;
  pendingAllocations: Record<string, unknown>;
}

export interface GovernanceState {
  proposals: Record<string, unknown>;
}

export const PLATFORM_ISSUER = "PLATFORM_ISSUER";
export const PLATFORM_ESCROW = "PLATFORM_ESCROW";

/** Deterministic property-token asset code, e.g. KOL1. */
export function tokenCodeFor(property: { slug: string }): string {
  const clean = property.slug.replace(/[^a-z0-9]/gi, "").toUpperCase();
  return `KOL${clean.slice(0, 8)}`.slice(0, 12);
}

export interface DeployedContracts {
  token: string;
  offering: string;
  distributor: string;
  governance: string;
}

/**
 * Deploy the contract suite for a property. Idempotent — re-running returns the
 * existing addresses.
 */
export async function deployContracts(input: {
  propertyId: string;
  propertySlug: string;
  propertyName: string;
  unitPriceStroops: string;
  capacityUnits: number;
}): Promise<DeployedContracts> {
  const assetCode = tokenCodeFor({ slug: input.propertySlug });

  const token = await ensureContract("PROPERTY_TOKEN", input.propertyId, {
    assetCode,
    issuer: PLATFORM_ISSUER,
    assetName: `${input.propertyName} Token`,
    supplyCap: input.capacityUnits.toString(),
    totalSupply: "0",
  });

  const offering = await ensureContract("OFFERING", input.propertyId, {
    status: "DRAFT",
    propertyId: input.propertyId,
    offeringLabel: `${input.propertyName} — Offering`,
    unitPriceStroops: input.unitPriceStroops,
    capacityUnits: input.capacityUnits,
    subscribedUnits: 0,
    raisedStroops: "0",
    tokenAddress: token,
  });

  const distributor = await ensureContract("DIVIDEND_DISTRIBUTOR", input.propertyId, {
    status: "IDLE",
    remainingStroops: "0",
    pendingAllocations: {},
  });

  const governance = await ensureContract("GOVERNANCE", input.propertyId, {
    proposals: {},
  });

  return { token, offering, distributor, governance };
}

export async function getContractAddresses(propertyId: string): Promise<DeployedContracts | null> {
  const rows = await prisma.contractState.findMany({ where: { propertyId } });
  const byKind = new Map(rows.map((r) => [r.kind, r.address]));
  if (!byKind.has("PROPERTY_TOKEN")) return null;
  return {
    token: byKind.get("PROPERTY_TOKEN")!,
    offering: byKind.get("OFFERING")!,
    distributor: byKind.get("DIVIDEND_DISTRIBUTOR")!,
    governance: byKind.get("GOVERNANCE")!,
  };
}

async function tokenState(address: string): Promise<PropertyTokenState> {
  const row = await prisma.contractState.findUniqueOrThrow({ where: { address } });
  return row.state as unknown as PropertyTokenState;
}

export async function getOfferingState(offeringAddress: string): Promise<OfferingContractState> {
  const row = await prisma.contractState.findUniqueOrThrow({ where: { address: offeringAddress } });
  return row.state as unknown as OfferingContractState;
}

export async function getDistributorState(distributorAddress: string): Promise<DistributorState> {
  const row = await prisma.contractState.findUniqueOrThrow({ where: { address: distributorAddress } });
  return row.state as unknown as DistributorState;
}

// ---------------------------------------------------------------------------
// PropertyToken
// ---------------------------------------------------------------------------

export async function tokenTotalSupply(tokenAddress: string): Promise<bigint> {
  const state = await tokenState(tokenAddress);
  return BigInt(state.totalSupply);
}

// ---------------------------------------------------------------------------
// Offering
// ---------------------------------------------------------------------------

export async function subscribeOffering(
  offeringAddress: string,
  args: { investor: string; units: number; memo?: string }
): Promise<ContractCallResult> {
  return getChain().callContract(offeringAddress, "subscribe", args as Record<string, unknown>);
}

// ---------------------------------------------------------------------------
// DividendDistributor
// ---------------------------------------------------------------------------

export async function fundDistribution(
  distributorAddress: string,
  args: {
    funder: string;
    label: string;
    amountStroops: bigint;
    allocations: Array<{ id: string; investor: string; amountStroops: string }>;
  }
): Promise<ContractCallResult> {
  return getChain().callContract(distributorAddress, "fund", {
    funder: args.funder,
    label: args.label,
    amountStroops: args.amountStroops.toString(),
    allocations: args.allocations,
  });
}

export async function claimDistribution(
  distributorAddress: string,
  args: { allocationId: string }
): Promise<ContractCallResult> {
  return getChain().callContract(distributorAddress, "claim", {
    allocationId: args.allocationId,
  });
}

// ---------------------------------------------------------------------------
// Governance
// ---------------------------------------------------------------------------

export async function proposeOnChain(
  governanceAddress: string,
  args: { proposalId: string; proposer: string; title: string; quorumStroops: bigint }
): Promise<ContractCallResult> {
  return getChain().callContract(governanceAddress, "propose", {
    proposalId: args.proposalId,
    proposer: args.proposer,
    title: args.title,
    quorumStroops: args.quorumStroops.toString(),
  });
}

export async function voteOnChain(
  governanceAddress: string,
  args: { proposalId: string; voter: string; choice: "FOR" | "AGAINST"; powerStroops: bigint }
): Promise<ContractCallResult> {
  return getChain().callContract(governanceAddress, "vote", {
    proposalId: args.proposalId,
    voter: args.voter,
    choice: args.choice,
    powerStroops: args.powerStroops.toString(),
  });
}

export async function finalizeOnChain(
  governanceAddress: string,
  args: { proposalId: string }
): Promise<ContractCallResult> {
  return getChain().callContract(governanceAddress, "finalize", {
    proposalId: args.proposalId,
  });
}

export async function executeOnChain(
  governanceAddress: string,
  args: { proposalId: string }
): Promise<ContractCallResult> {
  return getChain().callContract(governanceAddress, "execute", {
    proposalId: args.proposalId,
  });
}
