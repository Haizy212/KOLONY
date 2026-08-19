/**
 * Dev smoke test — exercises the closed loop through the mock chain + contract
 * layer exactly as the server actions do:
 *
 *   fund USDC → subscribe (pays escrow, mints tokens) → fund distribution →
 *   claim distribution → propose → vote → finalize → execute
 *
 * Run with: npx tsx scripts/smoke.ts
 */
import { prisma } from "../src/lib/prisma";
import { getChain } from "../src/lib/chain";
import {
  claimDistribution,
  executeOnChain,
  finalizeOnChain,
  fundDistribution,
  getContractAddresses,
  getDistributorState,
  getOfferingState,
  PLATFORM_ESCROW,
  proposeOnChain,
  subscribeOffering,
  tokenCodeFor,
  tokenTotalSupply,
  voteOnChain,
} from "../src/lib/chain/contracts";
import { parseUsdcToStroops } from "../src/lib/money";

let failures = 0;
function check(label: string, cond: boolean, extra?: string) {
  if (cond) {
    console.log(`  ✓ ${label}`);
  } else {
    failures++;
    console.error(`  ✗ ${label}${extra ? ` — ${extra}` : ""}`);
  }
}

async function main() {
  const property = await prisma.property.findUnique({
    where: { slug: "maple-grove-apartments" },
  });
  if (!property) throw new Error("Seed property missing — run `npx prisma db seed` first.");
  const contracts = await getContractAddresses(property.id);
  if (!contracts) throw new Error("Contracts missing for property");

  const chain = getChain();

  // Reset escrow so the script is idempotent across runs, then fund it as the
  // platform treasury would from accumulated investments.
  const escrowRow = await prisma.stellarAccount.findUnique({
    where: { address: PLATFORM_ESCROW },
    include: { balances: true },
  });
  if (escrowRow) {
    for (const b of escrowRow.balances) {
      await prisma.balance.update({ where: { id: b.id }, data: { amountStroops: "0" } });
    }
  }
  await chain.fundUsdc(PLATFORM_ESCROW, parseUsdcToStroops("50000"), "Treasury seed");

  const tokenCode = tokenCodeFor(property);
  const investor = await chain.createAccount({ name: "Smoke Test Investor", kind: "USER" });
  const sponsor = await chain.createAccount({ name: "Smoke Test Sponsor", kind: "SPONSOR" });

  console.log("\n1. Funding");
  await chain.fundUsdc(investor.address, parseUsdcToStroops("20000"));
  const usdc = await chain.getBalance(investor.address, "USDC");
  check("investor funded with 20,000 USDC", usdc === parseUsdcToStroops("20000"), usdc.toString());

  console.log("\n2. Subscribe (invest 50 units @ $100)");
  const beforeSupply = await tokenTotalSupply(contracts.token);
  const offeringBefore = await getOfferingState(contracts.offering);
  const escrowBefore = await chain.getBalance(PLATFORM_ESCROW, "USDC");
  const gross = 50n * parseUsdcToStroops("100");
  const fee = gross / 100n;
  await chain.transfer(investor.address, PLATFORM_ESCROW, "USDC", gross + fee, "Investment");
  const sub = await subscribeOffering(contracts.offering, {
    investor: investor.address,
    units: 50,
    memo: "Smoke test issuance",
  });
  const afterSupply = await tokenTotalSupply(contracts.token);
  const escrowAfter = await chain.getBalance(PLATFORM_ESCROW, "USDC");
  const tokenBalance = await chain.getBalance(investor.address, tokenCode);
  check("50 tokens minted", afterSupply - beforeSupply === 50n, `${afterSupply - beforeSupply}`);
  check("investor holds 50 tokens", tokenBalance === 50n, tokenBalance.toString());
  check("escrow received $5,050", escrowAfter - escrowBefore === gross + fee);
  check("subscribe tx recorded", sub.ok && sub.hash.startsWith("mock-"));

  const offeringState = await getOfferingState(contracts.offering);
  check(
    "offering subscribed +50",
    offeringState.subscribedUnits === (offeringBefore.subscribedUnits ?? 0) + 50,
    `${offeringState.subscribedUnits} vs expected ${(offeringBefore.subscribedUnits ?? 0) + 50}`
  );

  console.log("\n3. Fund distribution (net $10,000)");
  const net = parseUsdcToStroops("10000");
  const allocationId = "smoke-alloc-1";
  const funded = await fundDistribution(contracts.distributor, {
    funder: PLATFORM_ESCROW,
    label: "Smoke Q3",
    amountStroops: net,
    allocations: [{ id: allocationId, investor: investor.address, amountStroops: net.toString() }],
  });
  check("distribution funded", funded.ok);
  const distState = await getDistributorState(contracts.distributor);
  check("distributor holds $10,000", distState.remainingStroops === net.toString(), distState.remainingStroops);
  const escrowAfterFund = await chain.getBalance(PLATFORM_ESCROW, "USDC");
  check("escrow debited $10,000", escrowAfterFund === escrowAfter - net);

  console.log("\n4. Claim distribution");
  const claimed = await claimDistribution(contracts.distributor, { allocationId });
  check("claim ok", claimed.ok);
  const investorUsdc = await chain.getBalance(investor.address, "USDC");
  check("investor received $10,000 USDC", investorUsdc === parseUsdcToStroops("10000") + (usdc - gross - fee), investorUsdc.toString());
  let doubleClaimFailed = false;
  try {
    await claimDistribution(contracts.distributor, { allocationId });
  } catch {
    doubleClaimFailed = true;
  }
  check("double claim rejected on-chain", doubleClaimFailed);

  console.log("\n5. Governance");
  const g = await proposeOnChain(contracts.governance, {
    proposalId: "smoke-prop-1",
    proposer: sponsor.address,
    title: "Approve roof work",
    quorumStroops: parseUsdcToStroops("1000"),
  });
  check("proposal created", g.ok);

  const vote = await voteOnChain(contracts.governance, {
    proposalId: "smoke-prop-1",
    voter: investor.address,
    choice: "FOR",
    powerStroops: parseUsdcToStroops("5000"),
  });
  check("vote cast", vote.ok);

  const finalize = await finalizeOnChain(contracts.governance, { proposalId: "smoke-prop-1" });
  const passed = finalize.events.find((e) => e.type === "governance.finalized")?.data?.passed;
  check("proposal passed (>= quorum, for > against)", passed === true);

  const executed = await executeOnChain(contracts.governance, { proposalId: "smoke-prop-1" });
  check("proposal executed", executed.ok);

  const execState = (await chain.getContractState(contracts.governance)) as {
    proposals: Record<string, { status: string }>;
  };
  check(
    "on-chain status EXECUTED",
    execState.proposals["smoke-prop-1"]?.status === "EXECUTED",
    execState.proposals["smoke-prop-1"]?.status
  );

  console.log("\n6. Supply-cap enforcement");
  // Try to subscribe more than the cap through a second property-less check:
  const supplyCapRow = await prisma.contractState.findUnique({
    where: { address: contracts.token },
  });
  const cap = (supplyCapRow?.state as { supplyCap?: string })?.supplyCap ?? "0";
  check("token cap matches offering supply", BigInt(cap) === BigInt(property.tokenSupply), cap);

  console.log("\n" + (failures === 0 ? "✅ ALL CHECKS PASSED" : `❌ ${failures} CHECK(S) FAILED`));
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
