"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole, requireUser } from "@/lib/auth";
import {
  executeOnChain,
  finalizeOnChain,
  getContractAddresses,
  proposeOnChain,
  voteOnChain,
} from "@/lib/chain/contracts";
import { toStroops } from "@/lib/money";
import { logAudit } from "@/lib/audit";

const VOTING_WINDOW_MS = 5 * 60 * 1000; // 5 minutes for the demo
const DEFAULT_TIMELOCK_SECONDS = 60;

export type GovernanceState = { error?: string; ok?: boolean; message?: string };

/** Sponsor: create a proposal on a property they manage. */
export async function createProposalAction(
  propertyId: string,
  _prev: GovernanceState,
  formData: FormData
): Promise<GovernanceState> {
  const user = await requireRole("SPONSOR", "ADMIN");
  const parsed = z
    .object({
      title: z.string().min(3, "Title is required"),
      description: z.string().min(10, "Description must be at least 10 characters"),
    })
    .safeParse({
      title: formData.get("title"),
      description: formData.get("description"),
    });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const property = await prisma.property.findUnique({ where: { id: propertyId } });
  if (!property) return { error: "Property not found" };

  const contracts = await getContractAddresses(propertyId);
  if (!contracts) return { error: "Contracts not deployed." };

  const totalIssuedWeight =
    BigInt(property.tokensIssued) * toStroops(property.unitPriceStroops);
  const quorum = (totalIssuedWeight * 10n) / 100n; // 10% of issued economic weight

  const proposal = await prisma.governanceProposal.create({
    data: {
      propertyId,
      proposerId: user.id,
      title: parsed.data.title,
      description: parsed.data.description,
      status: "ACTIVE",
      quorumStroops: quorum.toString(),
      snapshotUnits: property.tokensIssued,
      votingEndsAt: new Date(Date.now() + VOTING_WINDOW_MS),
      timelockSeconds: DEFAULT_TIMELOCK_SECONDS,
    },
  });

  try {
    const result = await proposeOnChain(contracts.governance, {
      proposalId: proposal.id,
      proposer: `SPONSOR:${user.email}`,
      title: proposal.title,
      quorumStroops: quorum,
    });
    await prisma.governanceProposal.update({
      where: { id: proposal.id },
      data: { txHash: result.hash },
    });
    await logAudit(user.id, user.email, "governance.proposed", "GovernanceProposal", proposal.id, {
      propertyId,
      quorumStroops: quorum.toString(),
      txHash: result.hash,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to submit proposal." };
  }

  revalidatePath(`/console/properties/${propertyId}/governance`);
  revalidatePath(`/app/governance`);
  return { ok: true, message: "Proposal submitted." };
}

/** Investor: cast a vote weighted by their holdings. */
export async function voteAction(
  proposalId: string,
  choice: "FOR" | "AGAINST"
): Promise<GovernanceState> {
  const user = await requireUser();
  const proposal = await prisma.governanceProposal.findUnique({
    where: { id: proposalId },
  });
  if (!proposal) return { error: "Proposal not found" };
  if (proposal.status !== "ACTIVE") return { error: "Voting is closed." };
  if (new Date() > proposal.votingEndsAt) return { error: "Voting period has ended." };

  const holding = await prisma.holding.findUnique({
    where: { userId_propertyId: { userId: user.id, propertyId: proposal.propertyId } },
  });
  if (!holding || holding.units <= 0) return { error: "You must hold units to vote." };

  const property = await prisma.property.findUniqueOrThrow({
    where: { id: proposal.propertyId },
  });
  const power = BigInt(holding.units) * toStroops(property.unitPriceStroops);

  const existingVote = await prisma.governanceVote.findUnique({
    where: { proposalId_userId: { proposalId, userId: user.id } },
  });
  if (existingVote) return { error: "You have already voted." };

  const contracts = await getContractAddresses(proposal.propertyId);
  if (!contracts) return { error: "Contracts not deployed." };

  try {
    const result = await voteOnChain(contracts.governance, {
      proposalId,
      voter: (await prisma.wallet.findFirst({ where: { userId: user.id, isDefault: true } }))
        ?.address ?? user.email,
      choice,
      powerStroops: power,
    });
    await prisma.governanceVote.create({
      data: { proposalId, userId: user.id, choice, powerStroops: power.toString() },
    });
    await prisma.governanceProposal.update({
      where: { id: proposalId },
      data:
        choice === "FOR"
          ? { votesForStroops: (toStroops(proposal.votesForStroops) + power).toString() }
          : { votesAgainstStroops: (toStroops(proposal.votesAgainstStroops) + power).toString() },
    });
    await logAudit(user.id, user.email, "governance.voted", "GovernanceProposal", proposalId, {
      choice,
      powerStroops: power.toString(),
      txHash: result.hash,
    });
    revalidatePath("/app/governance");
    revalidatePath(`/console/properties/${proposal.propertyId}/governance`);
    return { ok: true, message: "Vote recorded." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Vote failed." };
  }
}

/** Finalize a proposal once voting ends; passed proposals enter the timelock. */
export async function finalizeProposalAction(proposalId: string): Promise<GovernanceState> {
  const user = await requireUser();
  const proposal = await prisma.governanceProposal.findUnique({ where: { id: proposalId } });
  if (!proposal) return { error: "Proposal not found" };
  if (proposal.status !== "ACTIVE") return { error: "Proposal is not active." };
  if (new Date() <= proposal.votingEndsAt) return { error: "Voting has not ended." };

  const contracts = await getContractAddresses(proposal.propertyId);
  if (!contracts) return { error: "Contracts not deployed." };

  try {
    const result = await finalizeOnChain(contracts.governance, { proposalId });
    const finalized = result.events.find((e) => e.type === "governance.finalized");
    const passed = finalized?.data?.passed === true;

    await prisma.governanceProposal.update({
      where: { id: proposalId },
      data: passed
        ? {
            status: "QUEUED",
            timelockEndsAt: new Date(Date.now() + proposal.timelockSeconds * 1000),
            txHash: result.hash,
          }
        : { status: "REJECTED", txHash: result.hash },
    });
    await logAudit(user.id, user.email, "governance.finalized", "GovernanceProposal", proposalId, {
      passed,
      txHash: result.hash,
    });
    revalidatePath("/app/governance");
    revalidatePath(`/console/properties/${proposal.propertyId}/governance`);
    return {
      ok: true,
      message: passed ? "Proposal passed and entered the timelock." : "Proposal was rejected.",
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Finalization failed." };
  }
}

/** Execute a queued proposal once the timelock has elapsed. */
export async function executeProposalAction(proposalId: string): Promise<GovernanceState> {
  const user = await requireRole("SPONSOR", "ADMIN");
  const proposal = await prisma.governanceProposal.findUnique({ where: { id: proposalId } });
  if (!proposal) return { error: "Proposal not found" };
  if (proposal.status !== "QUEUED") return { error: "Proposal is not queued." };
  if (!proposal.timelockEndsAt || new Date() < proposal.timelockEndsAt) {
    return { error: "Timelock has not elapsed." };
  }

  const contracts = await getContractAddresses(proposal.propertyId);
  if (!contracts) return { error: "Contracts not deployed." };

  try {
    const result = await executeOnChain(contracts.governance, { proposalId });
    await prisma.governanceProposal.update({
      where: { id: proposalId },
      data: { status: "EXECUTED", executedAt: new Date(), txHash: result.hash },
    });
    await logAudit(user.id, user.email, "governance.executed", "GovernanceProposal", proposalId, {
      txHash: result.hash,
    });
    revalidatePath("/app/governance");
    revalidatePath(`/console/properties/${proposal.propertyId}/governance`);
    return { ok: true, message: "Proposal executed on-chain." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Execution failed." };
  }
}
