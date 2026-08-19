/**
 * Browser end-to-end test — drives the real UI with Chromium (Playwright) and
 * walks the entire closed loop:
 *
 *   login → invest → holding → sponsor funds distribution → investor claims →
 *   sponsor proposes → investor votes → finalize → timelock → execute →
 *   sponsor creates offering → admin approves
 *
 * Run with: node scripts/e2e-browser.mjs   (dev server must be running)
 */
import { chromium } from "playwright";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

for (const line of readFileSync(".env", "utf8").split("\n")) {
  const m = line.match(/^([A-Z_]+)="?(.*?)"?$/);
  if (m) process.env[m[1]] = m[2];
}

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3100";
const prisma = new PrismaClient();
let failures = 0;

// Reset to canonical seeded state so the test is idempotent.
execSync("npx prisma db push --force-reset --skip-generate && npx prisma db seed", {
  stdio: "inherit",
});

function check(label, cond, extra) {
  if (cond) console.log(`  ✓ ${label}`);
  else {
    failures++;
    console.error(`  ✗ ${label}${extra ? ` — ${extra}` : ""}`);
  }
}

async function login(page, email) {
  await page.goto(`${BASE}/login`);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', "password123");
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/app\/overview|\/console|\/admin/);
}

const browser = await chromium.launch();
const investorCtx = await browser.newContext();
const sponsorCtx = await browser.newContext();
const adminCtx = await browser.newContext();
const investor = await investorCtx.newPage();
const sponsor = await sponsorCtx.newPage();
const admin = await adminCtx.newPage();

const property = await prisma.property.findUniqueOrThrow({ where: { slug: "maple-grove-apartments" } });

console.log("\n1. Investor login");
await login(investor, "investor@kolony.dev");
check("investor lands on overview", investor.url().includes("/app/overview"));

console.log("\n2. Invest 40 units ($4,000)");
await investor.goto(`${BASE}/app/properties/${property.slug}`);
await investor.fill('input[name="units"]', "40");
await investor.click('button:has-text("Review & invest")', { noWaitAfter: true });
await investor.waitForURL(/\/app\/portfolio/);
check("redirected to portfolio", investor.url().includes("/app/portfolio"));
check("success banner shown", await investor.locator("text=Investment settled").count() > 0);
const holding = await prisma.holding.findUnique({
  where: { userId_propertyId: { userId: (await prisma.user.findFirstOrThrow({ where: { email: "investor@kolony.dev" } })).id, propertyId: property.id } },
});
check("holding created with 40 units", holding?.units === 40, JSON.stringify(holding));

console.log("\n3. Sponsor funds a distribution");
await login(sponsor, "sponsor@kolony.dev");
await sponsor.goto(`${BASE}/console/properties/${property.id}/overview`);
await sponsor.fill('input[name="label"]', "Browser E2E Q3 2026");
await sponsor.fill('input[name="grossIncome"]', "5000");
await sponsor.fill('input[name="expenses"]', "1000");
await sponsor.fill('input[name="reserves"]', "500");
await sponsor.click('button:has-text("Create distribution period")', { noWaitAfter: true });
await sponsor.waitForSelector("text=Distribution period created.");
const period = await prisma.distributionPeriod.findFirstOrThrow({
  where: { propertyId: property.id, label: "Browser E2E Q3 2026" },
});
check("period created, net $3,500", period.netDistributableStroops === "35000000000", period.netDistributableStroops);
await sponsor.click('button:has-text("Fund on-chain")', { noWaitAfter: true });
await sponsor.waitForSelector('button:has-text("Fund on-chain")', { state: "detached" });
const funded = await prisma.distributionPeriod.findUniqueOrThrow({ where: { id: period.id } });
check("period funded on-chain", funded.status === "FUNDED" && !!funded.txHash, funded.status);

console.log("\n4. Investor claims distribution");
await investor.goto(`${BASE}/app/distributions`);
await investor.click('button:has-text("Claim to wallet")', { noWaitAfter: true });
await investor.waitForSelector('button:has-text("Claim to wallet")', { state: "detached" });
const alloc = await prisma.distributionAllocation.findFirstOrThrow({ where: { periodId: period.id } });
check("allocation claimed", alloc.claimStatus === "CLAIMED" && !!alloc.txHash, alloc.claimStatus);
const dist = await prisma.contractState.findFirstOrThrow({
  where: { propertyId: property.id, kind: "DIVIDEND_DISTRIBUTOR" },
});
check("distributor drained", dist.state.remainingStroops === "0", String(dist.state.remainingStroops));

console.log("\n5. Governance: propose → vote → finalize → execute");
await sponsor.goto(`${BASE}/console/properties/${property.id}/governance`);
await sponsor.fill('input[name="title"]', "Browser E2E: Roof replacement");
await sponsor.fill('textarea[name="description"]', "Approve the $20,000 roof replacement budget from operating reserves.");
await sponsor.click('button:has-text("Submit proposal")', { noWaitAfter: true });
await sponsor.waitForSelector("text=Proposal submitted.");
const proposal = await prisma.governanceProposal.findFirstOrThrow({ where: { title: "Browser E2E: Roof replacement" } });
check("proposal created on-chain", proposal.status === "ACTIVE" && !!proposal.txHash, proposal.status);

await investor.goto(`${BASE}/app/governance`);
await investor.click('button:has-text("For")', { noWaitAfter: true });
await investor.waitForSelector("text=You voted");
const voted = await prisma.governanceProposal.findUniqueOrThrow({ where: { id: proposal.id } });
check("vote recorded", voted.votesForStroops !== "0", voted.votesForStroops);

// Fast-forward voting window via DB, then finalize.
await prisma.governanceProposal.update({
  where: { id: proposal.id },
  data: { votingEndsAt: new Date(Date.now() - 1000) },
});
await investor.reload();
await investor.click('button:has-text("Finalize result")', { noWaitAfter: true });
await investor.waitForSelector("text=In timelock");
const queued = await prisma.governanceProposal.findUniqueOrThrow({ where: { id: proposal.id } });
check("proposal passed → QUEUED", queued.status === "QUEUED" && !!queued.timelockEndsAt, queued.status);

// Fast-forward timelock, then execute as sponsor.
await prisma.governanceProposal.update({
  where: { id: proposal.id },
  data: { timelockEndsAt: new Date(Date.now() - 1000) },
});
await sponsor.reload();
await sponsor.click('button:has-text("Execute proposal")', { noWaitAfter: true });
await sponsor.waitForSelector('button:has-text("Execute proposal")', { state: "detached" });
const executed = await prisma.governanceProposal.findUniqueOrThrow({ where: { id: proposal.id } });
check("proposal executed", executed.status === "EXECUTED" && !!executed.executedAt, executed.status);

console.log("\n6. Sponsor creates offering → admin approves");
await sponsor.goto(`${BASE}/console/properties/new`);
await sponsor.fill('input[name="name"]', "Browser E2E Tech Park");
await sponsor.fill('input[name="location"]', "Phoenix, AZ");
await sponsor.fill('input[name="propertyType"]', "Industrial");
await sponsor.fill('textarea[name="description"]', "A browser E2E industrial property for the admin approval flow.");
await sponsor.fill('input[name="targetRaise"]', "250000");
await sponsor.fill('input[name="unitPrice"]', "125");
await sponsor.fill('input[name="minInvestment"]', "1250");
await sponsor.fill('input[name="tokenSupply"]', "2000");
await sponsor.click('button:has-text("Create offering & submit for review")', { noWaitAfter: true });
await sponsor.waitForURL(/\/console$/);
const newProp = await prisma.property.findFirstOrThrow({ where: { name: "Browser E2E Tech Park" } });
check("offering submitted for review", newProp.status === "UNDER_REVIEW", newProp.status);

await login(admin, "admin@kolony.dev");
await admin.goto(`${BASE}/admin/offerings`);
const row = admin.locator('tr', { hasText: "Browser E2E Tech Park" });
await row.locator('button:has-text("Approve & open")').click({ noWaitAfter: true });
await row.locator('button:has-text("Approve & open")').waitFor({ state: "detached" });
const opened = await prisma.property.findUniqueOrThrow({ where: { id: newProp.id } });
const offeringContract = await prisma.contractState.findFirstOrThrow({
  where: { propertyId: newProp.id, kind: "OFFERING" },
});
check("offering opened", opened.status === "OPEN", opened.status);
check("offering contract OPEN on-chain", offeringContract.state.status === "OPEN", String(offeringContract.state.status));

console.log("\n7. New investor registers and sees the offering");
const newInvestorCtx = await browser.newContext();
const newInvestor = await newInvestorCtx.newPage();
await newInvestor.goto(`${BASE}/register`);
await newInvestor.fill('input[name="name"]', "Pat New");
await newInvestor.fill('input[name="email"]', "pat@kolony.dev");
await newInvestor.fill('input[name="password"]', "password123");
await newInvestor.click('button:has-text("Create account")');
await newInvestor.waitForURL(/\/app\/overview/);
check("registration auto-creates wallet + KYC prompt", (await newInvestor.locator("text=Complete identity verification").count()) > 0);
// Verify KYC, then check the new offering is investable-eligible.
await newInvestor.goto(`${BASE}/app/verification`);
await newInvestor.click('button:has-text("Run mock verification")');
await newInvestor.waitForSelector("text=You are verified.");
check("mock KYC approved", (await prisma.user.findFirstOrThrow({ where: { email: "pat@kolony.dev" } })).kycStatus === "APPROVED");
await newInvestor.goto(`${BASE}/app/properties/browser-e2e-tech-park`);
check("new offering room shows invest form", (await newInvestor.locator('input[name="units"]').count()) > 0);

console.log("\n" + (failures === 0 ? "✅ BROWSER E2E PASSED" : `❌ ${failures} CHECK(S) FAILED`));
await prisma.$disconnect();
await browser.close();
process.exit(failures === 0 ? 0 : 1);
