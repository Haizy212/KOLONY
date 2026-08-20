import { createHash, randomUUID } from "crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  type AccountKind,
  type ChainAccount,
  type ChainProvider,
  type ContractCallResult,
  type TxReceipt,
} from "@/lib/chain/provider";

export class ChainError extends Error {}

const USDC_CODE = "USDC";
const ZERO = 0n;

function formatStroops(amount: bigint): string {
  const whole = amount / 10_000_000n;
  const frac = (amount % 10_000_000n).toString().padStart(7, "0");
  return `${whole}.${frac.slice(0, 2)}`;
}

function txHash(parts: string[]): string {
  const seed = `${parts.join("|")}|${randomUUID()}`;
  return `mock-${createHash("sha256").update(seed).digest("hex").slice(0, 56)}`;
}

function contractAddress(propertyId: string, kind: string): string {
  const digest = createHash("sha256").update(`${propertyId}:${kind}`).digest("hex");
  return `C${digest.slice(0, 55)}`.toUpperCase();
}

/**
 * MockChainProvider — an in-process, DB-backed simulation of the Stellar network
 * and Soroban contracts. Balances live in the Balance table, every action emits
 * a StellarTransaction row (so explorers/receipts work), and contract state lives
 * in ContractState. It implements exactly the ChainProvider interface so a real
 * Soroban provider can be swapped in later.
 */
export class MockChainProvider implements ChainProvider {
  readonly name = "mock-soroban";

  /** Credit an account's balance by amount (creating the row if needed). */
  private async credit(address: string, assetCode: string, amountStroops: bigint) {
    const account = await this.ensureAccount(address);
    await this.ensureBalance(account.id, assetCode);
    const current = BigInt(
      (await prisma.balance.findUnique({
        where: { accountId_assetCode: { accountId: account.id, assetCode } },
      }))?.amountStroops ?? "0"
    );
    await prisma.balance.update({
      where: { accountId_assetCode: { accountId: account.id, assetCode } },
      data: { amountStroops: (current + amountStroops).toString() },
    });
  }

  private async ensureAccount(address: string, kind?: AccountKind, name?: string) {
    return prisma.stellarAccount.upsert({
      where: { address },
      create: { address, kind: kind ?? "USER", name },
      update: { name: name ?? undefined, kind: kind ?? undefined },
    });
  }

  private async ensureBalance(accountId: string, assetCode: string) {
    return prisma.balance.upsert({
      where: { accountId_assetCode: { accountId, assetCode } },
      create: { accountId, assetCode, amountStroops: "0" },
      update: {},
    });
  }

  /** Simulated Stellar ledger sequence — every transaction lands in the next ledger. */
  private async nextLedgerSeq(): Promise<number> {
    const last = await prisma.stellarTransaction.findFirst({
      orderBy: { ledgerSeq: "desc" },
      select: { ledgerSeq: true },
    });
    return (last?.ledgerSeq ?? 0) + 1;
  }

  private async getBalanceRow(address: string, assetCode: string) {
    const account = await this.ensureAccount(address);
    return this.ensureBalance(account.id, assetCode);
  }

  async createAccount(input: { name?: string; kind: AccountKind }): Promise<ChainAccount> {
    const address = `G${createHash("sha256").update(randomUUID()).digest("hex").slice(0, 55)}`.toUpperCase();
    const account = await this.ensureAccount(address, input.kind, input.name);
    return { address: account.address, name: account.name ?? undefined, kind: account.kind };
  }

  async fundUsdc(address: string, amountStroops: bigint, memo?: string): Promise<TxReceipt> {
    if (amountStroops <= ZERO) throw new ChainError("Amount must be positive");
    const issuer = await this.ensureAccount("PLATFORM_ISSUER", "PLATFORM", "Platform USDC Issuer");
    await this.credit(address, USDC_CODE, amountStroops);

    const hash = txHash(["FUND", address, USDC_CODE, amountStroops.toString()]);
    await prisma.stellarTransaction.create({
      data: {
        hash,
        type: "TRANSFER",
        fromId: issuer.address,
        toId: address,
        assetCode: USDC_CODE,
        amountStroops: amountStroops.toString(),
        memo: memo ?? "Testnet USDC faucet",
        ledgerSeq: await this.nextLedgerSeq(),
      },
    });
    return { hash, status: "CONFIRMED", summary: `Funded ${formatStroops(amountStroops)} USDC` };
  }

  async getBalance(address: string, assetCode: string): Promise<bigint> {
    const row = await this.getBalanceRow(address, assetCode);
    return BigInt(row.amountStroops);
  }

  async mint(assetCode: string, to: string, amountStroops: bigint, memo?: string): Promise<TxReceipt> {
    if (amountStroops <= ZERO) throw new ChainError("Amount must be positive");
    const asset = await prisma.stellarAsset.findUnique({ where: { code: assetCode } });
    if (!asset) throw new ChainError(`Unknown asset ${assetCode}`);
    await this.credit(to, assetCode, amountStroops);
    const hash = txHash(["MINT", assetCode, to, amountStroops.toString()]);
    await prisma.stellarTransaction.create({
      data: {
        hash,
        type: "MINT",
        toId: to,
        assetCode,
        amountStroops: amountStroops.toString(),
        memo,
        ledgerSeq: await this.nextLedgerSeq(),
      },
    });
    return { hash, status: "CONFIRMED", summary: `Minted ${assetCode}` };
  }

  async transfer(
    from: string,
    to: string,
    assetCode: string,
    amountStroops: bigint,
    memo?: string
  ): Promise<TxReceipt> {
    if (amountStroops <= ZERO) throw new ChainError("Amount must be positive");
    const fromAccount = await this.ensureAccount(from);
    const toAccount = await this.ensureAccount(to);
    await this.ensureBalance(fromAccount.id, assetCode);
    await this.ensureBalance(toAccount.id, assetCode);

    const fromRow = await prisma.balance.findUnique({
      where: { accountId_assetCode: { accountId: fromAccount.id, assetCode } },
    });
    const fromBalance = BigInt(fromRow?.amountStroops ?? "0");
    if (fromBalance < amountStroops) {
      throw new ChainError(`Insufficient ${assetCode} balance`);
    }

    const toRow = await prisma.balance.findUnique({
      where: { accountId_assetCode: { accountId: toAccount.id, assetCode } },
    });
    await prisma.$transaction([
      prisma.balance.update({
        where: { accountId_assetCode: { accountId: fromAccount.id, assetCode } },
        data: { amountStroops: (fromBalance - amountStroops).toString() },
      }),
      prisma.balance.update({
        where: { accountId_assetCode: { accountId: toAccount.id, assetCode } },
        data: { amountStroops: (BigInt(toRow?.amountStroops ?? "0") + amountStroops).toString() },
      }),
    ]);

    const hash = txHash(["XFR", from, to, assetCode, amountStroops.toString()]);
    await prisma.stellarTransaction.create({
      data: {
        hash,
        type: "TRANSFER",
        fromId: from,
        toId: to,
        assetCode,
        amountStroops: amountStroops.toString(),
        memo,
        ledgerSeq: await this.nextLedgerSeq(),
      },
    });
    return { hash, status: "CONFIRMED", summary: `Transferred ${assetCode}` };
  }

  // -------------------------------------------------------------------------
  // Contract simulation
  // -------------------------------------------------------------------------

  private async getContract(contractId: string) {
    const contract = await prisma.contractState.findUnique({ where: { address: contractId } });
    if (!contract) throw new ChainError(`Unknown contract ${contractId}`);
    return contract;
  }

  async getContractState(contractId: string): Promise<Record<string, unknown>> {
    const contract = await this.getContract(contractId);
    return (contract.state ?? {}) as Record<string, unknown>;
  }

  private async recordContractCall(
    contractId: string,
    method: string,
    kind: string,
    ok: boolean
  ): Promise<string> {
    const hash = txHash(["CALL", contractId, method, ok ? "ok" : "fail"]);
    await prisma.stellarTransaction.create({
      data: {
        hash,
        type: "CONTRACT_CALL",
        contractId,
        contractKind: kind as never,
        method,
        status: ok ? "CONFIRMED" : "FAILED",
        ledgerSeq: await this.nextLedgerSeq(),
      },
    });
    return hash;
  }

  async callContract(
    contractId: string,
    method: string,
    args: Record<string, unknown>
  ): Promise<ContractCallResult> {
    const contract = await this.getContract(contractId);
    const state = (contract.state ?? {}) as Record<string, unknown>;

    let next: Record<string, unknown>;
    const events: ContractCallResult["events"] = [];

    switch (contract.kind) {
      case "PROPERTY_TOKEN":
        next = await this.propertyToken(state, method, args, events);
        break;
      case "OFFERING":
        next = await this.offering(state, method, args, events);
        break;
      case "DIVIDEND_DISTRIBUTOR":
        next = await this.dividendDistributor(state, method, args, events);
        break;
      case "GOVERNANCE":
        next = await this.governance(state, method, args, events);
        break;
      default:
        throw new ChainError(`Unsupported contract kind`);
    }

    await prisma.contractState.update({
      where: { address: contractId },
      data: { state: next as Prisma.InputJsonValue },
    });
    const hash = await this.recordContractCall(contractId, method, contract.kind, true);
    return { hash, ok: true, events, state: next };
  }

  // --- PropertyToken -------------------------------------------------------

  private async propertyToken(
    state: Record<string, unknown>,
    method: string,
    args: Record<string, unknown>,
    events: ContractCallResult["events"]
  ): Promise<Record<string, unknown>> {
    const cap = BigInt(String(state.supplyCap ?? "0"));
    const supply = BigInt(String(state.totalSupply ?? "0"));
    switch (method) {
      case "mint": {
        const amount = BigInt(String(args.amount ?? "0"));
        if (supply + amount > cap) throw new ChainError("Exceeds supply cap");
        await this.mint(String(state.assetCode), String(args.to), amount, args.memo as string);
        const nextSupply = supply + amount;
        events.push({ type: "token.minted", data: { to: args.to, amount: amount.toString(), totalSupply: nextSupply.toString() } });
        return { ...state, totalSupply: nextSupply.toString() };
      }
      case "transfer": {
        await this.transfer(
          String(args.from),
          String(args.to),
          String(state.assetCode),
          BigInt(String(args.amount ?? "0")),
          args.memo as string
        );
        events.push({ type: "token.transferred", data: { from: args.from, to: args.to, amount: String(args.amount) } });
        return state;
      }
      case "balance_of":
        return { ...state, balance: (await this.getBalance(String(args.address), String(state.assetCode))).toString() };
      case "total_supply":
        return { ...state, totalSupply: supply.toString() };
      case "supply_cap":
        return { ...state, supplyCap: cap.toString() };
      default:
        throw new ChainError(`Unknown PropertyToken method ${method}`);
    }
  }

  // --- Offering ------------------------------------------------------------

  private async offering(
    state: Record<string, unknown>,
    method: string,
    args: Record<string, unknown>,
    events: ContractCallResult["events"]
  ): Promise<Record<string, unknown>> {
    switch (method) {
      case "status":
        return state;
      case "subscribe": {
        if (String(state.status ?? "") !== "OPEN") throw new ChainError("Offering is not open");
        const units = Number(args.units ?? 0);
        const capacity = Number(state.capacityUnits ?? 0);
        const subscribed = Number(state.subscribedUnits ?? 0);
        if (units <= 0) throw new ChainError("Units must be positive");
        if (subscribed + units > capacity) throw new ChainError("Offering capacity exceeded");

        // Mint property tokens to the investor.
        const tokenContract = await prisma.contractState.findUnique({
          where: { address: String(state.tokenAddress) },
        });
        if (!tokenContract) throw new ChainError("Property token contract missing");
        const tokenState = tokenContract.state as Record<string, unknown>;
        const tokenCall = await this.propertyToken(tokenState, "mint", {
          to: args.investor,
          amount: BigInt(units).toString(),
          memo: `Issuance for offering ${String(state.offeringLabel ?? "")}`,
        }, events);
        await prisma.contractState.update({
          where: { address: String(state.tokenAddress) },
          data: { state: tokenCall as Prisma.InputJsonValue },
        });

        const nextSubscribed = subscribed + units;
        const nextRaised = BigInt(String(state.raisedStroops ?? "0")) +
          BigInt(units) * BigInt(String(state.unitPriceStroops ?? "0"));
        events.push({
          type: "offering.subscribed",
          data: { investor: args.investor, units, subscribed: nextSubscribed },
        });
        return {
          ...state,
          subscribedUnits: nextSubscribed,
          raisedStroops: nextRaised.toString(),
          status: nextSubscribed >= capacity ? "FULLY_FUNDED" : state.status,
        };
      }
      default:
        throw new ChainError(`Unknown Offering method ${method}`);
    }
  }

  // --- DividendDistributor -------------------------------------------------

  private async dividendDistributor(
    state: Record<string, unknown>,
    method: string,
    args: Record<string, unknown>,
    events: ContractCallResult["events"]
  ): Promise<Record<string, unknown>> {
    switch (method) {
      case "status":
        return state;
      case "fund": {
        const amount = BigInt(String(args.amountStroops ?? "0"));
        const pending = (state.pendingAllocations as Record<string, unknown> | undefined) ?? {};
        // Funders: transfer USDC from the funding account into the distributor.
        if (args.funder) {
          await this.transfer(
            String(args.funder),
            String(state.address),
            "USDC",
            amount,
            `Distribution funding: ${String(args.label ?? "")}`
          );
        }
        for (const alloc of (args.allocations as Array<Record<string, unknown>>) ?? []) {
          pending[String(alloc.id)] = {
            investor: alloc.investor,
            amountStroops: alloc.amountStroops,
            claimed: false,
          };
        }
        const remaining = BigInt(String(state.remainingStroops ?? "0")) + amount;
        events.push({
          type: "distribution.funded",
          data: { label: args.label, amount: amount.toString(), remaining: remaining.toString() },
        });
        return { ...state, remainingStroops: remaining.toString(), pendingAllocations: pending };
      }
      case "claim": {
        const allocationId = String(args.allocationId ?? "");
        const pending = (state.pendingAllocations as Record<string, unknown> | undefined) ?? {};
        const alloc = pending[allocationId] as Record<string, unknown> | undefined;
        if (!alloc) throw new ChainError("Unknown allocation");
        if (alloc.claimed) throw new ChainError("Allocation already claimed");
        const amount = BigInt(String(alloc.amountStroops ?? "0"));
        const remaining = BigInt(String(state.remainingStroops ?? "0"));
        if (remaining < amount) throw new ChainError("Distributor has insufficient funds");
        await this.transfer(String(state.address), String(alloc.investor), "USDC", amount, `Distribution claim ${allocationId}`);
        pending[allocationId] = { ...alloc, claimed: true };
        events.push({
          type: "distribution.claimed",
          data: { allocationId, investor: alloc.investor, amount: amount.toString() },
        });
        return {
          ...state,
          remainingStroops: (remaining - amount).toString(),
          pendingAllocations: pending,
        };
      }
      default:
        throw new ChainError(`Unknown DividendDistributor method ${method}`);
    }
  }

  // --- Governance ----------------------------------------------------------

  private async governance(
    state: Record<string, unknown>,
    method: string,
    args: Record<string, unknown>,
    events: ContractCallResult["events"]
  ): Promise<Record<string, unknown>> {
    switch (method) {
      case "propose": {
        const proposals = (state.proposals as Record<string, unknown> | undefined) ?? {};
        const proposalId = String(args.proposalId ?? "");
        proposals[proposalId] = {
          title: args.title,
          proposer: args.proposer,
          status: "ACTIVE",
          quorumStroops: String(args.quorumStroops ?? "0"),
          votesFor: "0",
          votesAgainst: "0",
        };
        events.push({ type: "governance.proposed", data: { proposalId } });
        return { ...state, proposals };
      }
      case "vote": {
        const proposals = (state.proposals as Record<string, unknown> | undefined) ?? {};
        const proposalId = String(args.proposalId ?? "");
        const proposal = proposals[proposalId] as Record<string, unknown> | undefined;
        if (!proposal) throw new ChainError("Unknown proposal");
        if (proposal.status !== "ACTIVE") throw new ChainError("Proposal is not active");
        const power = BigInt(String(args.powerStroops ?? "0"));
        const key = `voted:${proposalId}:${String(args.voter ?? "")}`;
        if (state[key]) throw new ChainError("Already voted");
        const forVotes = BigInt(String(proposal.votesFor ?? "0"));
        const againstVotes = BigInt(String(proposal.votesAgainst ?? "0"));
        if (args.choice === "FOR") proposal.votesFor = (forVotes + power).toString();
        else proposal.votesAgainst = (againstVotes + power).toString();
        proposals[proposalId] = proposal;
        events.push({
          type: "governance.voted",
          data: { proposalId, voter: args.voter, choice: args.choice, power: power.toString() },
        });
        return { ...state, proposals, [key]: args.choice };
      }
      case "finalize": {
        const proposals = (state.proposals as Record<string, unknown> | undefined) ?? {};
        const proposalId = String(args.proposalId ?? "");
        const proposal = proposals[proposalId] as Record<string, unknown> | undefined;
        if (!proposal) throw new ChainError("Unknown proposal");
        const forVotes = BigInt(String(proposal.votesFor ?? "0"));
        const againstVotes = BigInt(String(proposal.votesAgainst ?? "0"));
        const quorum = BigInt(String(proposal.quorumStroops ?? "0"));
        const total = forVotes + againstVotes;
        const passed = total >= quorum && forVotes > againstVotes;
        proposal.status = passed ? "PASSED" : "REJECTED";
        proposals[proposalId] = proposal;
        events.push({
          type: "governance.finalized",
          data: { proposalId, passed, forVotes: forVotes.toString(), againstVotes: againstVotes.toString() },
        });
        return { ...state, proposals };
      }
      case "execute": {
        const proposals = (state.proposals as Record<string, unknown> | undefined) ?? {};
        const proposalId = String(args.proposalId ?? "");
        const proposal = proposals[proposalId] as Record<string, unknown> | undefined;
        if (!proposal) throw new ChainError("Unknown proposal");
        if (proposal.status !== "PASSED") throw new ChainError("Only passed proposals can execute");
        proposal.status = "EXECUTED";
        proposals[proposalId] = proposal;
        events.push({ type: "governance.executed", data: { proposalId } });
        return { ...state, proposals };
      }
      default:
        throw new ChainError(`Unknown Governance method ${method}`);
    }
  }
}

/** Look up or lazily create a contract address + state row for a property. */
export async function ensureContract(
  kind: "PROPERTY_TOKEN" | "OFFERING" | "DIVIDEND_DISTRIBUTOR" | "GOVERNANCE",
  propertyId: string,
  initial: Record<string, unknown>
): Promise<string> {
  const address = contractAddress(propertyId, kind);
  const existing = await prisma.contractState.findUnique({ where: { address } });
  if (existing) return existing.address;
  const assetCode =
    kind === "PROPERTY_TOKEN" && initial.assetCode
      ? String(initial.assetCode)
      : undefined;
  await prisma.contractState.create({
    data: { kind, address, propertyId, state: { ...initial, address } },
  });
  if (assetCode) {
    await prisma.stellarAsset.upsert({
      where: { code: assetCode },
      create: { code: assetCode, issuer: String(initial.issuer ?? "PLATFORM_ISSUER"), name: String(initial.assetName ?? assetCode) },
      update: {},
    });
  }
  return address;
}
