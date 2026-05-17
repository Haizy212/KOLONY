# Project D — Fractional Real Estate Ownership Platform

## Product Blueprint and Functional Specification

**Status:** Product definition / implementation blueprint  
**Primary network:** Stellar  
**Smart-contract platform:** Soroban  
**Settlement asset:** USDC on Stellar  
**Target clients:** Web application, mobile application, sponsor/admin console, compliance console  
**Audience:** Product, design, engineering, smart-contract, compliance, and open-source contributors

> This document describes the intended product and technical behavior. It is not legal, tax, securities, investment, or property-management advice. Real-estate tokenization must launch only in jurisdictions, ownership structures, and investor markets approved by qualified legal and compliance professionals.

---

## 1. Product Summary

The platform enables verified investors to discover, evaluate, purchase, hold, govern, receive income from, and potentially trade fractional interests in real-estate assets.

Each offering represents an interest in a legally structured property-owning entity, normally an SPV or equivalent legal wrapper. The blockchain token records the digital ownership or economic-rights instrument; it does not replace the deed, company agreement, offering memorandum, transfer restrictions, or other legally controlling documents.

Investors can:

- Browse property offerings and due-diligence materials.
- Complete identity, sanctions, accreditation, suitability, and jurisdiction checks.
- Invest from a low minimum, subject to offering and regulatory limits.
- Track ownership, valuation, rental income, expenses, and distributions.
- Vote on permitted property-level decisions.
- Receive USDC distributions and export tax records.
- List eligible interests on a compliant secondary marketplace.
- Deposit and withdraw through supported Stellar anchors.

Property sponsors and operators can:

- Create and manage offerings.
- Upload legal and financial documents.
- Configure token supply, pricing, restrictions, and distribution schedules.
- Report rent, expenses, occupancy, valuation, and maintenance events.
- Submit governance proposals.
- Reconcile off-chain funds with on-chain distributions.

---

## 2. Goals and Non-Goals

### 2.1 Goals

1. Reduce the capital and operational friction of compliant fractional property investing.
2. Make ownership records, income distributions, documents, and property performance auditable.
3. Provide fast, low-cost USDC settlement on Stellar.
4. Give investors a clear portfolio and reporting experience rather than a crypto-only interface.
5. Establish a modular foundation for future properties, jurisdictions, sponsors, and integrations.
6. Produce a contributor-friendly open-source codebase with bounded modules and testable issues.

### 2.2 Non-goals for the first release

- Replacing licensed brokers, property managers, custodians, transfer agents, or legal entities.
- Promising instant liquidity for every offering.
- Allowing unrestricted anonymous trading.
- Using an oracle as the sole source of legal ownership.
- Supporting every jurisdiction at launch.
- Offering leveraged trading, derivatives, or borrowing against property tokens.
- Automatically making investment recommendations.

---

## 3. Personas and Roles

| Role | Primary needs | Main surface |
|---|---|---|
| Visitor | Understand the product and review public offerings | Marketing site, public marketplace |
| Investor | Invest, monitor holdings, receive income, vote, withdraw | Web app, mobile app |
| Sponsor | Create offerings and raise capital | Sponsor console |
| Property manager | Report operating performance and expenses | Operator console |
| Compliance officer | Review KYC/KYB, restrictions, transfers, and audit events | Compliance console |
| Administrator | Manage users, offerings, disputes, and platform settings | Admin console |
| Auditor | Inspect immutable records, documents, reports, and activity | Read-only audit views |
| Support agent | Resolve onboarding, payment, and account issues | Support console |

### Role permissions

Permissions must be explicit, server-enforced, and visible in the audit log. Frontend route protection alone is insufficient.

- **Investor:** read eligible listings, subscribe, transfer when eligible, vote, claim distributions.
- **Sponsor:** manage only assigned offerings and submit records for approval.
- **Operator:** submit property performance and maintenance records; cannot mint or alter ownership.
- **Compliance officer:** review verification cases and approve/reject restricted actions.
- **Administrator:** platform-wide configuration and emergency controls, protected by MFA and approval workflows.
- **Auditor:** read-only access to finalized records and evidence.

---

## 4. Core Product Principles

1. **Legal truth over token truth:** legal documents and approved off-chain records govern the instrument.
2. **Compliance before transfer:** a token transfer is not valid for the platform unless both parties and the transaction pass configured rules.
3. **Explain every number:** NAV, yield, fees, performance, and distribution calculations show their source and timestamp.
4. **Progressive disclosure:** beginners see the investment outcome; advanced users can inspect Stellar transactions, contract state, and documents.
5. **No false liquidity:** clearly label lockups, holding periods, transfer windows, market depth, and estimated—not guaranteed—execution.
6. **Privacy by default:** keep personally identifiable information off-chain; store only hashes, identifiers, statuses, and necessary events on-chain.

---

## 5. Application Information Architecture

### 5.1 Public pages

- `/` — Landing page and value proposition
- `/how-it-works` — Ownership model, risks, settlement, and fees
- `/properties` — Public property marketplace
- `/properties/:propertyId` — Public offering overview
- `/learn` — Educational content and glossary
- `/legal` — Terms, privacy, risk disclosures, disclosures by jurisdiction
- `/status` — Platform and anchor service status
- `/help` — Support center

### 5.2 Authenticated investor pages

- `/app/overview` — Portfolio summary and alerts
- `/app/properties` — Eligible offerings
- `/app/properties/:propertyId` — Full offering room and investment flow
- `/app/portfolio` — Holdings, allocation, performance, and valuation
- `/app/portfolio/:holdingId` — Holding detail and activity
- `/app/distributions` — Pending, paid, and claimed income
- `/app/marketplace` — Eligible secondary listings and orders
- `/app/governance` — Proposals, voting, and delegation
- `/app/documents` — Legal, tax, and account documents
- `/app/transactions` — Deposits, purchases, transfers, distributions, withdrawals
- `/app/verification` — KYC/KYB status and required actions
- `/app/notifications` — Alerts and communication preferences
- `/app/settings` — Profile, wallets, security, currency, language, and privacy

### 5.3 Sponsor and operations pages

- `/console` — Console home
- `/console/properties` — Property and offering management
- `/console/properties/new` — Offering creation wizard
- `/console/properties/:propertyId/overview` — Asset operations dashboard
- `/console/properties/:propertyId/documents` — Document room
- `/console/properties/:propertyId/financials` — Income, expenses, NAV, and distributions
- `/console/properties/:propertyId/governance` — Proposals and approvals
- `/console/properties/:propertyId/investors` — Investor and allocation records
- `/console/reconciliation` — Bank, anchor, escrow, and on-chain reconciliation
- `/console/reports` — Financial, compliance, and tax exports

### 5.4 Compliance and administration pages

- `/admin/dashboard`
- `/admin/users`
- `/admin/verification`
- `/admin/transfers`
- `/admin/offerings`
- `/admin/disputes`
- `/admin/audit-log`
- `/admin/anchors`
- `/admin/settings`

---

## 6. Investor Experience

### 6.1 Onboarding

1. Create an account with email or phone.
2. Set up or connect a Stellar wallet.
3. Select country of residence, tax residence, investor type, and base currency.
4. Accept terms, privacy notice, risk disclosures, and electronic communications consent.
5. Complete KYC, sanctions screening, and any offering-specific suitability or accreditation checks.
6. Add a payout method through a supported anchor, where applicable.
7. See a verification checklist with clear statuses: not started, in review, action required, approved, or rejected.

Onboarding must support save-and-resume, accessible document capture, localized instructions, manual review, and a clear reason for every requested document.

### 6.2 Discovering a property

Property cards show:

- Hero image and location at the permitted level of precision.
- Property type and investment strategy.
- Target raise, amount raised, remaining availability, and minimum investment.
- Indicative purchase price, projected yield, occupancy, and hold period.
- Risk label and liquidity restrictions.
- Offering status: draft, under review, open, fully funded, operating, paused, exited.

Filters include property type, geography, minimum investment, target yield, hold period, risk category, funding status, and income frequency. All projections must be labeled as projections and link to assumptions.

### 6.3 Offering detail room

Tabs:

1. **Overview:** investment thesis, sponsor, property summary, timeline, and key metrics.
2. **Financials:** rent, expenses, debt, reserves, projected cash flow, NAV methodology, and sensitivity scenarios.
3. **Documents:** appraisal, title/deed evidence, SPV documents, leases, insurance, inspection reports, offering memorandum, and risk disclosures.
4. **Ownership:** token supply, price per unit, investor limits, lockup, transfer restrictions, and distribution policy.
5. **Operations:** occupancy, maintenance, tenant concentration, incidents, and reporting history.
6. **Governance:** current proposals, voting rights, quorum, and timelock rules.
7. **Activity:** on-chain issuance, purchases, distributions, and approved transfers.

### 6.4 Investment flow

The investment checkout must show a reviewable quote before signature:

- Property and offering name.
- Number of units.
- Unit price and gross investment.
- Platform, issuance, anchor, and network fees.
- Expected token quantity.
- Estimated settlement time.
- Holding, resale, and redemption restrictions.
- Wallet receiving the tokens.
- Expiration time for the quote.

Flow: `Select amount → Eligibility check → Review disclosures → Deposit/choose USDC → Sign transaction → Settlement pending → Confirmed → Receipt`.

No investment can proceed if KYC, jurisdiction, wallet authorization, offering capacity, or required disclosures are incomplete.

### 6.5 Portfolio dashboard

Top-level cards:

- Total invested capital.
- Current estimated value.
- Net income received.
- Accrued distribution.
- Unrealized gain/loss.
- Portfolio income yield.
- Next expected distribution.

Visualizations:

- Allocation by property and geography.
- Income versus expenses over time.
- NAV and valuation history.
- Distribution history.
- Liquidity and lockup timeline.

The dashboard must distinguish **estimated**, **reported**, **settled**, and **realized** values.

### 6.6 Distribution experience

Investors can view distribution statements showing:

- Property and distribution period.
- Eligible units and ownership snapshot.
- Gross rental income.
- Operating expenses, reserves, taxes, and fees.
- Net distributable amount.
- Investor gross share, withholding, and net amount.
- Transaction hash and payment status.

Actions: claim, withdraw to an anchor, reinvest where permitted, download statement, and set distribution preferences. Failed payments enter a retry and support workflow rather than silently disappearing.

### 6.7 Governance experience

Proposal cards show the question, proposer, property, voting dates, quorum, current result, and execution state. The voting modal explains:

- Voting power and snapshot date.
- Options and consequences.
- Whether delegation is active.
- Timelock period after passage.
- Relevant documents and financial impact.

Users can vote, change a vote before close if permitted, delegate, view quorum progress, and inspect finalized results.

### 6.8 Secondary marketplace

The marketplace supports compliant peer-to-peer listings for eligible holdings:

- List units with price, quantity, expiry, and minimum fill.
- Browse order book or approved marketplace offers.
- Preview fees, restrictions, and estimated proceeds.
- Run buyer eligibility and transfer checks before settlement.
- Sign and settle in USDC.
- Cancel unfilled listings.

The UI must visibly communicate that a listing does not guarantee a buyer or execution. Restricted offerings may use bulletin-board indications rather than an executable market.

---

## 7. Sponsor and Property Operations

### 7.1 Offering creation wizard

Steps:

1. Property identity and address.
2. Legal wrapper and ownership structure.
3. Sponsor, operator, and service-provider details.
4. Capital stack and target raise.
5. Token supply, unit price, minimum, and investor limits.
6. Financial model and distribution schedule.
7. Compliance restrictions and eligible jurisdictions.
8. Documents and media.
9. Internal review and approval.
10. Publish offering.

Every material change after approval creates a new version, requires review, and preserves the previous version in the audit trail.

### 7.2 Property operations

Operators can submit:

- Monthly rent collected and occupancy.
- Operating expenses and invoices.
- Maintenance requests and completed work.
- Insurance events and claims.
- Tenant or lease events, subject to privacy rules.
- Valuation updates and appraisal documents.
- Distributions and reserve movements.

Submitted records are marked draft until approved or reconciled. Investors see publication date, reporting period, source, and reviewer.

### 7.3 Distribution administration

Distribution workflow:

`Create period → Import/reconcile income → Deduct approved costs → Calculate eligible holders → Compliance review → Sponsor approval → Contract funding → On-chain distribution → Reconcile → Publish statements`.

The system must support monthly, quarterly, and event-triggered distributions, snapshot dates, late investor handling, withholding, failed payments, and reruns with idempotency protection.

---

## 8. Compliance, Legal, and Risk Controls

These are product requirements, not a substitute for jurisdiction-specific advice.

### 8.1 Identity and eligibility

- KYC/KYB and sanctions screening before holding or transferring restricted assets.
- Investor eligibility and accreditation status where required.
- Jurisdiction allowlists and denylists by offering.
- Wallet ownership verification.
- Age and tax-residency checks as required.
- Periodic rescreening and document expiry tracking.

### 8.2 Asset controls

Property assets use Stellar authorization controls where appropriate:

- Authorization required for holding and transfer.
- Issuer-controlled freeze or clawback only under disclosed legal and compliance procedures.
- Transfer hooks or an approval service for platform-enforced restrictions.
- Supply cap and issuance authority protected by multisignature controls.
- Separate testnet assets and contracts from production assets.

### 8.3 Privacy

Do not put names, addresses, identity documents, tax IDs, or raw KYC results on-chain. Store encrypted records off-chain with:

- Encryption at rest and in transit.
- Tenant isolation.
- Role-based access.
- Short-lived signed document URLs.
- Access logging.
- Retention and deletion policies.
- Document hashes anchored on-chain when evidence integrity is needed.

### 8.4 Risk disclosures

Every investment surface must present, in plain language:

- Loss of principal risk.
- Property, tenant, vacancy, debt, interest-rate, insurance, and operator risk.
- Valuation uncertainty.
- Limited or unavailable liquidity.
- Regulatory and transfer restrictions.
- Smart-contract, wallet, oracle, anchor, and operational risks.
- Distribution uncertainty.
- Tax considerations.

Users must acknowledge the applicable disclosures, and the acknowledgment version must be recorded.

---

## 9. Technical Architecture

### 9.1 High-level architecture

```text
Web / Mobile Clients
        |
API Gateway + Auth + RBAC
        |
Application Services
  |       |        |         |
KYC   Offerings  Portfolio  Marketplace
  |       |        |         |
Document Store  PostgreSQL  Event Indexer
        |           |
        +---- Stellar SDK / Soroban RPC
                       |
                Stellar Network
             Assets + Soroban Contracts
```

### 9.2 Frontend

- React with Next.js and TypeScript.
- Responsive web app with mobile-first investment flows.
- React Native companion app for portfolio, alerts, distributions, and governance.
- Accessible component system using WCAG 2.2 AA targets.
- Wallet adapters for supported Stellar wallets, beginning with Freighter and WalletConnect-compatible options.
- Server-side rendering for public property pages where useful.

### 9.3 Backend services

- Node.js/TypeScript API services.
- PostgreSQL for users, properties, offerings, reporting, compliance metadata, orders, and indexed events.
- Redis for queues, rate limits, quotes, locks, and notification jobs.
- Object storage for encrypted documents and media.
- IPFS/Arweave pinning for public evidence and durable content where appropriate.
- Background workers for KYC webhooks, Stellar ingestion, calculations, notifications, reports, and reconciliation.

### 9.4 Smart contracts

Recommended contracts:

1. **PropertyToken**
   - Mint, burn, transfer, authorization, metadata reference, supply cap.
2. **Offering**
   - Offering state, subscription windows, unit price, capacity, eligibility references.
3. **DividendDistributor**
   - Funding, holder snapshot, proportional distribution, claim tracking, completion.
4. **Governance**
   - Proposal creation, voting snapshot, quorum, delegation, timelock, execution.
5. **MarketplaceSettlement**
   - Listing/order settlement, fee routing, eligibility callback or approval reference.
6. **Treasury / Escrow**
   - Controlled platform and property funds with multisignature approval.

Contracts should use audited, minimal responsibilities. Complex compliance decisions remain in an authorized policy service, while the final transaction path is enforced by Stellar asset controls and contract checks.

### 9.5 Oracles and reporting

Valuation and performance data are not purely on-chain facts. The system must record:

- Source and provider.
- Effective date and reporting period.
- Methodology and assumptions.
- Reviewer and approval state.
- Hash of supporting evidence.
- Whether the value is estimated, reported, or finalized.

Oracle updates should be authenticated, rate-limited, versioned, and protected from a single-source failure.

---

## 10. Data Model

Core entities:

- `User`
- `Wallet`
- `VerificationCase`
- `Jurisdiction`
- `Sponsor`
- `Property`
- `Offering`
- `OfferingVersion`
- `LegalEntity`
- `PropertyToken`
- `Holding`
- `InvestmentOrder`
- `MarketplaceListing`
- `MarketplaceTrade`
- `DistributionPeriod`
- `DistributionAllocation`
- `GovernanceProposal`
- `GovernanceVote`
- `Document`
- `Valuation`
- `Expense`
- `MaintenanceEvent`
- `AnchorTransaction`
- `StellarTransaction`
- `Notification`
- `AuditEvent`

Important invariants:

- A holding cannot exceed the offering's issued and authorized supply.
- A distribution allocation is calculated from a recorded snapshot and is idempotent.
- A trade cannot settle if buyer or seller eligibility changes before settlement.
- Every material offering change is versioned.
- Every on-chain action is linked to a transaction hash and indexed status.
- Financial totals are stored with currency, precision, source, and timestamp.

---

## 11. API Surface

Example REST resources:

```text
GET    /api/properties
GET    /api/properties/:id
POST   /api/offerings/:id/eligibility-check
POST   /api/offerings/:id/quotes
POST   /api/investments
GET    /api/portfolio
GET    /api/holdings/:id
GET    /api/distributions
POST   /api/distributions/:id/claim
GET    /api/governance/proposals
POST   /api/governance/proposals/:id/vote
GET    /api/marketplace/listings
POST   /api/marketplace/listings
POST   /api/marketplace/orders
POST   /api/verification/webhooks/:provider
GET    /api/documents/:id/download
GET    /api/transactions/:id
```

API requirements:

- Typed request and response schemas.
- Idempotency keys for financial writes.
- Pagination and stable cursors.
- Audit events for privileged mutations.
- Webhook signature validation.
- Rate limiting and abuse protection.
- No secret or raw identity data in logs.

---

## 12. Security Requirements

- Multisignature administration for minting, clawback, treasury, and contract upgrades.
- Hardware-backed signing for production issuer keys where available.
- Separation of testnet, staging, and production credentials.
- MFA for administrators, sponsors, compliance officers, and payout approvals.
- Transaction simulation and human-readable signing previews.
- Reconciliation alerts for any mismatch between expected and observed balances.
- Dependency, container, secret, and vulnerability scanning in CI.
- Contract unit, integration, invariant, fuzz, and testnet acceptance tests.
- Rate limits for login, KYC submission, quotes, listing creation, and withdrawals.
- Fraud detection for wallet reuse, rapid transfers, sanctions hits, and anomalous funding.
- Incident runbooks for key compromise, anchor outage, oracle error, chain outage, and data breach.

---

## 13. Notifications and Communications

Channels: in-app, email, push, and SMS where configured.

Events:

- Verification action required or completed.
- Offering opened, nearly funded, fully funded, paused, or updated.
- Investment quote expiry and settlement confirmation.
- Distribution declared, available, paid, failed, or retried.
- Governance proposal opened, closing soon, passed, queued, or executed.
- Marketplace listing filled, partially filled, expired, or canceled.
- Valuation or material property report published.
- Security login, wallet change, withdrawal, and account recovery.

Users control non-essential notifications; regulatory, security, and transaction notices cannot be disabled where required.

---

## 14. MVP Scope

### Included

- Account creation and Stellar wallet connection.
- KYC status integration with a provider abstraction.
- Public property marketplace with two sample testnet properties.
- Offering detail page with documents, metrics, risks, and disclosures.
- Testnet USDC investment flow.
- Property token issuance and holding display.
- Portfolio dashboard.
- Simulated or testnet rental distribution.
- Basic sponsor console for one offering.
- Basic admin review queue and audit log.
- Transaction explorer links and settlement receipts.

### Deferred

- Production fiat on/off-ramp.
- Full secondary order book and AMM.
- Automated tax form filing.
- Cross-border jurisdiction expansion.
- Delegated governance.
- Advanced valuation oracles.
- Native mobile app beyond responsive web and notification proof of concept.
- Automated reinvestment.

### MVP success criteria

- A verified test user can complete onboarding and connect a wallet.
- An eligible user can review disclosures, invest in a testnet offering, and see the token in their portfolio.
- A sponsor can publish an approved monthly report.
- An operator can fund a distribution and investors can claim it.
- A governance proposal can be created, voted on, timelocked, and finalized.
- All financial actions have a reproducible audit trail.

---

## 15. Delivery Roadmap

### Phase 0 — Discovery and compliance design

- Confirm launch jurisdiction and legal wrapper.
- Define asset rights, restrictions, disclosures, and transfer model.
- Select KYC, custody/wallet, anchor, document, and notification providers.
- Produce threat model and data protection assessment.

### Phase 1 — Foundation

- Repository, environments, CI, design system, authentication, RBAC.
- Stellar wallet connection and testnet transaction service.
- Core schema, audit events, document storage, and notification framework.

### Phase 2 — Tokenized offering MVP

- Property and offering management.
- PropertyToken and Offering contracts.
- Public marketplace and offering room.
- Eligibility checks, subscription quotes, and testnet settlement.

### Phase 3 — Income and governance

- Reporting, expense records, valuation history.
- DividendDistributor contract and investor statements.
- Proposal, voting, delegation, timelock, and notification flows.

### Phase 4 — Liquidity and production readiness

- Compliant secondary marketplace.
- Anchor deposit and withdrawal.
- Reconciliation, monitoring, security review, contract audit, and operational runbooks.

### Phase 5 — Scale

- Mobile application.
- More jurisdictions and property types.
- Reinvestment, advanced analytics, insurance integration, and sponsor APIs.

---

## 16. Contributor-Ready Backlog

### Smart contracts

- Build `PropertyToken` with mint, burn, transfer, authorization, and supply-cap checks.
- Build `DividendDistributor` with snapshot-based proportional allocation and idempotent claims.
- Build `Governance` with quorum, weighted votes, delegation, timelock, and execution.
- Build a testnet `Offering` contract with capacity and subscription-window checks.
- Add contract invariant and fuzz tests for supply, ownership, and distribution arithmetic.

### Frontend

- Create accessible property listing cards and filter controls.
- Build offering detail room with document viewer and risk disclosure acknowledgment.
- Build multi-step investment checkout with quote expiry and transaction states.
- Build portfolio analytics with estimated versus realized metrics.
- Build governance portal with proposal, vote, quorum, and timelock states.
- Build distribution statement and claim experience.
- Build responsive compliance and onboarding checklist.

### Backend and data

- Implement Stellar event indexer with replay and reconciliation.
- Create offering and property management API.
- Implement eligibility policy service with versioned decisions.
- Build distribution calculation worker with idempotency and audit output.
- Build NAV and performance calculation service with source metadata.
- Implement encrypted document service with signed URLs and access logs.

### Integrations

- Add a KYC provider adapter and signed webhook handler.
- Add SEP-6/SEP-24 anchor adapter for deposits and withdrawals.
- Add IPFS/Arweave document publication and hash anchoring.
- Add email, SMS, and push notification adapters.

### Operations and security

- Build admin review queue for verification and restricted transfers.
- Add reconciliation dashboard for fiat, USDC, token supply, and distributions.
- Add transaction monitoring and anomaly alerts.
- Write incident runbooks and disaster-recovery procedures.
- Complete smart-contract audit preparation and testnet deployment checklist.

Each issue should include scope, dependencies, acceptance criteria, test expectations, security considerations, and a link to the relevant interface or contract specification.

---

## 17. Definition of Done

A feature is complete when:

- The user flow is implemented for the correct role and state.
- API authorization and server-side validation are complete.
- Loading, empty, error, retry, and success states are designed.
- Financial values show currency, precision, source, and timestamp.
- Accessibility and responsive behavior are verified.
- Audit events and transaction hashes are recorded where applicable.
- Unit and integration tests cover normal and failure paths.
- Documentation and environment configuration are updated.
- Testnet acceptance has been completed for blockchain functionality.
- Compliance review has approved the feature for its intended jurisdiction and offering type.

---

## 18. Launch Checklist

### Product and legal

- [ ] Legal wrapper, offering documents, and investor rights approved.
- [ ] Launch jurisdictions and restrictions configured.
- [ ] Risk disclosures, terms, privacy, and consent records finalized.
- [ ] Property title, appraisal, insurance, leases, and due-diligence package verified.

### Technical

- [ ] Contracts deployed, verified, audited, and administered by multisig.
- [ ] Wallet, USDC, anchor, document, KYC, and notification integrations tested.
- [ ] Indexer replay and reconciliation tested.
- [ ] Backups, monitoring, alerting, and incident response tested.
- [ ] Production secrets isolated and rotated.

### Operations

- [ ] Sponsor and property-operator workflows trained.
- [ ] Support escalation and dispute procedures documented.
- [ ] Distribution approval and payout reconciliation rehearsed.
- [ ] Investor communications and support content published.

---

## 19. Cross-Project Extensions

The platform can later integrate with other Stellar ecosystem projects:

- **Decentralized identity:** reusable KYC and selective disclosure.
- **Parametric insurance:** property-level climate or disaster coverage.
- **Remittance aggregation:** local-currency funding and withdrawals.
- **Supply-chain provenance:** verified construction-material records.
- **AI trading tools:** analytics only, without delegating investment decisions.

These integrations should remain optional modules. The core ownership, compliance, reporting, and distribution flows must remain operable without them.

---

## 20. Recommended First Build

Start with one legally simple testnet property and a narrow closed-loop workflow:

`Sponsor creates offering → admin approves → verified investor connects wallet → investor buys testnet units with testnet USDC → portfolio updates → sponsor funds a simulated distribution → investor claims distribution → governance proposal is voted and timelocked`.

This slice proves the platform's central promise—transparent fractional ownership with fast settlement—without prematurely taking on every jurisdiction, anchor, liquidity model, or property-management edge case.

---

## 21. Additional Product Features

The following features extend the platform from a token purchase interface into a complete, trustworthy real-estate investment operating system.

### 21.1 Property comparison and decision tools

Investors should be able to compare up to four offerings side by side using consistent definitions:

- Minimum investment and unit price.
- Target raise and current funding progress.
- Property type, geography, and occupancy.
- Gross yield, net yield, projected cash-on-cash return, and hold period.
- Debt-to-value ratio and interest-rate exposure.
- Sponsor track record and fees.
- Distribution frequency and historical payment performance.
- Lockup, redemption, and secondary-market eligibility.
- Risk indicators and data freshness.

Additional tools:

- Save properties to a watchlist.
- Set alerts for funding progress, price changes, valuation updates, or distribution dates.
- Add private notes and tags to properties.
- Share a public offering link without exposing private investor data.
- Export a comparison report as PDF or CSV.

The platform must not convert comparison data into personalized investment advice. It should show assumptions and allow the investor to make the decision.

### 21.2 Investment calculator and scenario planner

Before investing, users can model:

- One-time investment versus recurring contributions.
- Reinvestment versus cash distributions.
- Occupancy decline.
- Rent growth or rent reduction.
- Maintenance and capex shocks.
- Property valuation changes.
- Interest-rate and refinancing scenarios.
- Currency conversion scenarios.

Each output must display a disclaimer, calculation date, input assumptions, and whether the result is historical, projected, or hypothetical.

### 21.3 Investor education and readiness center

Add a guided learning area with:

- Real-estate and tokenization glossary.
- Short lessons on yield, NAV, occupancy, cap rate, liquidity, and dilution.
- Interactive explanations of Stellar wallets, signing, fees, and transaction finality.
- “Before you invest” checklist.
- Knowledge checks before first investment.
- Fraud-awareness content and official support contact instructions.
- Jurisdiction-specific education modules.

The readiness center should be available in simple language, with screen-reader-friendly diagrams and localized currency examples.

### 21.4 Secure wallet and account management

Add:

- Multiple wallet support per user, with one designated settlement wallet.
- Wallet labeling and verification.
- New-wallet cooling-off period before large withdrawals.
- Withdrawal address allowlisting.
- Wallet change confirmation through a separate authenticated channel.
- Session management showing active devices and recent logins.
- MFA and passkey support for the platform account.
- Social or assisted recovery for the app account without ever storing a user's private key.
- Optional transaction limits and daily withdrawal limits.

The product must make it explicit that account recovery does not recover a self-custodied private key.

### 21.5 Property media and virtual due diligence

Offering rooms should support:

- High-resolution image galleries.
- Floor plans and site plans.
- 360-degree tours or video walkthroughs.
- Interactive map with permitted location precision.
- Nearby amenities and transport overlays.
- Inspection issue markers on floor plans.
- Document annotations and bookmarks.
- Document version comparison.
- Downloadable due-diligence package with watermarking.

Sensitive documents must use expiring access links and visible download/access logs.

### 21.6 Sponsor reputation and track record

Create a sponsor profile with verified, non-promotional information:

- Legal entity and operating regions.
- Number of offerings launched.
- Assets under management, where disclosure is permitted.
- Distribution history.
- Completed and exited properties.
- Historical reporting timeliness.
- Fees and related-party disclosures.
- Conflicts of interest.
- Independent reviews and audit status.

Performance metrics must distinguish platform-verified data from sponsor-provided claims.

### 21.7 Property health scorecard

Each operating property should have a reporting scorecard:

- Occupancy and lease expiry concentration.
- Rent collection rate.
- Net operating income.
- Expense variance versus budget.
- Reserve balance and reserve coverage.
- Maintenance backlog and average resolution time.
- Insurance status and renewal date.
- Debt maturity and covenant status.
- Valuation freshness.
- Reporting timeliness.

Color coding must have a documented legend and must not conceal the underlying numbers.

### 21.8 Maintenance, incident, and insurance tracking

Add an operations workflow for:

- Maintenance request creation and assignment.
- Priority, status, cost estimate, and completion evidence.
- Preventive maintenance schedules.
- Major incident reporting.
- Insurance policy records and expiry alerts.
- Claim status, supporting documents, and payout reconciliation.
- Investor-visible material incident notices.

Tenant names, personal contact details, and other protected information must never appear in investor-facing views.

### 21.9 Investor communications and reporting room

Each property should have a structured communication feed for:

- Monthly and quarterly reports.
- Sponsor letters.
- Material event notices.
- Distribution announcements.
- Governance notices.
- Valuation updates.
- Meeting recordings and presentation decks.

Investors can mark a notice as read, ask a question, and subscribe to property-specific updates. Questions should be visible to authorized investors when legally appropriate, with sponsor responses preserved in the audit trail.

### 21.10 Investor support and dispute center

Create a support center with:

- Searchable help articles.
- Guided issue reporting.
- Investment, distribution, wallet, document, and verification categories.
- Secure case attachments.
- Case status and response history.
- Service-level expectations.
- Escalation to compliance or operations.
- Dispute evidence collection.

Support staff should see only the minimum information needed for the case. Every privileged access to identity or financial records must be logged.

### 21.11 Tax and accounting center

Expand reporting with:

- Tax-lot tracking for each purchase, transfer, distribution, and sale.
- Cost basis and holding-period records.
- Withholding and residency data.
- Annual investor statements.
- Downloadable CSV, PDF, and machine-readable tax exports.
- Correction and amended-statement workflows.
- Accountant access using time-limited, read-only invitations.
- Clear distinction between platform-generated reports and official tax filings.

### 21.12 Multi-currency display and FX transparency

Allow users to choose a display currency while maintaining USDC settlement:

- Show original currency, conversion rate, rate timestamp, and source.
- Separate property performance from currency movement.
- Display fees and estimated net proceeds in both settlement and display currencies.
- Show FX spread or conversion fee before confirmation.
- Support local-currency reporting without pretending that the underlying asset is denominated in that currency.

### 21.13 Recurring investment and savings rules

For eligible offerings, add optional rules:

- Scheduled monthly or weekly investment.
- Maximum recurring amount.
- Pause, edit, or cancel schedule.
- Automatic purchase only after eligibility and offering-capacity checks.
- Distribution reinvestment percentage.
- Minimum cash balance.
- User confirmation for material changes.

Recurring features must never bypass KYC, sanctions screening, offering restrictions, or transaction limits.

### 21.14 Referrals and partner programs

Add an auditable referral system for sponsors, licensed introducers, and community partners:

- Unique referral links or codes.
- Attribution window and consent.
- Transparent fee disclosure.
- Compliance approval for eligible partners.
- Anti-self-referral and duplicate-account detection.
- Payout ledger and cancellation/clawback rules.

Referral incentives must not be presented as guaranteed investment returns or used to encourage unsuitable investing.

### 21.15 Accessibility and low-bandwidth mode

The app should support:

- Keyboard-only navigation.
- WCAG-compliant contrast, focus, labels, and error messaging.
- Screen-reader descriptions for charts and financial metrics.
- Reduced motion.
- Large-text and high-contrast modes.
- Plain-language mode.
- Low-bandwidth mode with compressed media and deferred galleries.
- Resumable uploads.
- Read-only cached portfolio data with visible “last updated” timestamps.

### 21.16 Platform status and service continuity

Add a public and authenticated status center showing:

- Stellar network status.
- Wallet connection status.
- KYC provider status.
- Anchor deposit and withdrawal status.
- Document service status.
- Marketplace status.
- Distribution processing status.
- Incident timeline and estimated resolution.

When a service is degraded, financial actions should be paused safely rather than left in an ambiguous state.

### 21.17 Data portability and user privacy controls

Users should be able to:

- Export profile, transaction, holding, distribution, and document metadata.
- Download a machine-readable activity archive.
- View consent history and data-access history.
- Revoke optional marketing consent.
- Request account closure subject to legal retention requirements.
- See which records cannot be deleted and why.

### 21.18 Admin rules engine and feature flags

Administrators need configurable, versioned rules for:

- Minimum investment.
- Maximum holding percentage.
- Investor and offering eligibility.
- Lockup periods.
- Transfer windows.
- Withdrawal limits.
- Required approvals.
- Distribution thresholds.
- Maintenance mode and emergency pause.

Rules must be tested in a sandbox, versioned, approved by authorized users, and evaluated consistently by the API and transaction workflow.

### 21.19 Reconciliation and treasury controls

Add a daily treasury dashboard that compares:

- Investor cash deposits.
- USDC held in operational wallets.
- Tokens issued and tokens held.
- Escrow balances.
- Distribution obligations.
- Anchor settlement status.
- Platform fees.
- Sponsor and property-level reserves.

Differences should produce alerts, assigned cases, evidence requests, and a resolution status. Manual adjustments require dual approval.

### 21.20 Analytics and product insights

Internal analytics should measure:

- Onboarding completion and KYC drop-off.
- Offering-page engagement.
- Investment conversion by eligibility stage.
- Settlement failure rate.
- Distribution claim and withdrawal rate.
- Marketplace listing and execution rate.
- Support volume and resolution time.
- Reporting timeliness by sponsor.
- Feature usage by device and connection quality.

Analytics events must avoid raw identity documents, full wallet secrets, and unnecessary personal data.

---

## 22. Additional Page and Navigation Requirements

Add these routes to the information architecture:

### Investor

- `/app/watchlist` — Saved properties, notes, and alerts.
- `/app/compare` — Side-by-side property comparison.
- `/app/calculator` — Scenario and investment calculator.
- `/app/education` — Learning and investor readiness.
- `/app/property/:propertyId/updates` — Property communication feed.
- `/app/property/:propertyId/operations` — Investor-safe operating metrics.
- `/app/tax` — Tax lots, statements, and exports.
- `/app/support` — Support cases and secure messages.
- `/app/security` — Devices, MFA, wallets, limits, and recovery.
- `/app/privacy` — Consent, access history, exports, and deletion requests.

### Sponsor and operator

- `/console/properties/:propertyId/maintenance` — Work orders and incidents.
- `/console/properties/:propertyId/insurance` — Policies and claims.
- `/console/properties/:propertyId/communications` — Investor updates.
- `/console/properties/:propertyId/underwriting` — Financial model and assumptions.
- `/console/sponsors/profile` — Sponsor verification and track record.
- `/console/referrals` — Partner attribution and payouts.

### Administration

- `/admin/rules` — Versioned eligibility and transaction rules.
- `/admin/treasury` — Balances, reconciliation, and approvals.
- `/admin/incidents` — Service incidents and emergency actions.
- `/admin/analytics` — Product, operational, and compliance metrics.
- `/admin/data-requests` — Export, retention, and privacy requests.

---

## 23. Expanded Data Model

Add these entities to the data model:

- `WatchlistItem`
- `PropertyAlert`
- `ComparisonSet`
- `ScenarioCalculation`
- `EducationLesson`
- `EducationCompletion`
- `SponsorProfile`
- `SponsorMetric`
- `PropertyReport`
- `LeaseSummary`
- `MaintenanceWorkOrder`
- `InsurancePolicy`
- `InsuranceClaim`
- `PropertyIncident`
- `CommunicationPost`
- `CommunicationReadReceipt`
- `SupportCase`
- `SupportMessage`
- `TaxLot`
- `TaxStatement`
- `FxQuote`
- `RecurringInvestmentRule`
- `ReferralPartner`
- `ReferralAttribution`
- `PlatformRule`
- `RuleVersion`
- `TreasuryAccount`
- `ReconciliationRun`
- `ReconciliationException`
- `ServiceIncident`
- `PrivacyRequest`
- `DeviceSession`
- `WalletLimit`

New invariants:

- A recurring investment rule cannot execute against an offering that is paused, closed, ineligible, or over capacity.
- A property report cannot become investor-visible without an approval state and reporting-period identifier.
- A maintenance or insurance record may expose financial impact without exposing protected tenant data.
- A tax lot must be traceable to its originating transaction and cannot be silently overwritten.
- A platform rule change must retain the previous version and the approving administrator.
- A reconciliation exception cannot be closed without evidence and an authorized resolution.

---

## 24. Expanded API Surface

```text
GET    /api/watchlist
POST   /api/watchlist
DELETE /api/watchlist/:propertyId
POST   /api/properties/compare
POST   /api/calculations/scenarios
GET    /api/education/lessons
POST   /api/education/:lessonId/complete
GET    /api/properties/:id/updates
GET    /api/properties/:id/operations
POST   /api/support/cases
GET    /api/support/cases
POST   /api/support/cases/:id/messages
GET    /api/tax/statements
GET    /api/tax/lots
POST   /api/fx/quotes
GET    /api/recurring-investments
POST   /api/recurring-investments
PATCH  /api/recurring-investments/:id
GET    /api/privacy/access-history
POST   /api/privacy/export
POST   /api/privacy/closure-request
GET    /api/security/sessions
DELETE /api/security/sessions/:id
GET    /api/admin/reconciliation
POST   /api/admin/reconciliation/:id/resolve
GET    /api/admin/rules
POST   /api/admin/rules
GET    /api/status
```

---

## 25. Expanded Smart-Contract and Service Modules

Potential additional modules:

1. **RecurringInvestmentService**
   - Stores user authorization and schedule off-chain.
   - Revalidates eligibility and capacity before every execution.
2. **EscrowVault**
   - Holds subscription funds until offering conditions are met.
   - Supports refund, cancellation, and failed-close handling.
3. **RedemptionQueue**
   - Manages sponsor buybacks or scheduled redemption windows without promising liquidity.
4. **FeeRouter**
   - Splits disclosed fees among platform, sponsor, operator, and approved partners.
5. **CorporateActions**
   - Handles splits, consolidations, transfers, property sale events, and token retirement.
6. **ReserveManager**
   - Tracks property reserves and prevents distributions that violate configured reserve policies.
7. **EvidenceRegistry**
   - Anchors hashes of appraisals, reports, insurance documents, and approved financial records.
8. **NotificationOrchestrator**
   - Delivers event-driven communications with deduplication and delivery tracking.
9. **RulesEvaluationService**
   - Evaluates versioned policy rules and returns a signed decision record.
10. **ReconciliationService**
    - Matches blockchain events, anchor records, bank records, and internal ledger entries.

Smart contracts should not hold more responsibility than necessary. Recurring schedules, analytics, document permissions, and support workflows belong off-chain; settlement, ownership, claims, timelocks, and disclosed fee routing require strong on-chain guarantees.

---

## 26. Additional MVP and Roadmap Priorities

### Add to MVP where practical

- Watchlist and property alerts.
- Property comparison.
- Investment calculator with clearly labeled scenarios.
- Investor education and readiness checklist.
- Security center with wallet labels, device sessions, and MFA.
- Basic property updates feed.
- Basic support case creation.
- Daily testnet reconciliation dashboard.
- Public status page.

### Prioritize immediately after MVP

- Tax-lot accounting and investor statements.
- Sponsor reputation and verified track record.
- Maintenance and insurance tracking.
- Multi-currency display and FX transparency.
- Recurring investments and reinvestment rules.
- Admin rules engine and treasury controls.
- Data export and privacy request workflows.

### Later-stage features

- Corporate actions and redemption queue.
- Advanced underwriting and stress testing.
- Partner referral program.
- Virtual tours and richer due-diligence media.
- Low-bandwidth mobile experience.
- Cross-project insurance and identity integrations.

---

## 27. Expanded Contributor Backlog

### Investor product

- Build watchlist, alerts, and saved investor notes.
- Create side-by-side property comparison component.
- Implement scenario calculator with explainable assumptions.
- Build education center with progress tracking and knowledge checks.
- Add secure wallet, session, MFA, and withdrawal-limit settings.
- Build tax center with tax-lot timeline and downloadable statements.

### Property operations

- Build maintenance work-order workflow with investor-safe summaries.
- Add insurance policy and claim tracker.
- Create property communications feed with read receipts.
- Implement sponsor profile and verified track-record metrics.
- Add property health scorecard with data freshness indicators.

### Platform operations

- Build support case management and secure case messaging.
- Implement rules engine with versioning, approvals, and rollback.
- Create treasury and reconciliation dashboard.
- Add service status page and incident management.
- Build privacy export and account-closure request flows.

### Financial infrastructure

- Implement escrow close, cancellation, and refund states.
- Build fee router with disclosed allocation and reconciliation.
- Add corporate-action event model for token splits, consolidation, sale, and retirement.
- Build redemption queue without implying guaranteed liquidity.
- Add recurring-investment worker with eligibility revalidation and idempotency.

### Quality and trust

- Add accessibility test fixtures for charts, tables, modals, and wallet signing.
- Build synthetic-data environment for KYC, properties, leases, and distributions.
- Create property-report approval workflow with immutable version history.
- Implement privacy-safe analytics event schema.
- Add end-to-end tests for degraded anchor, failed distribution, stale oracle, and chain outage scenarios.

---

## 28. Updated Recommended Build Sequence

The strongest build sequence is now:

1. **Trust foundation:** identity, wallet security, disclosures, education, status, support, and audit logging.
2. **Property discovery:** listings, comparison, watchlist, due diligence, calculator, and sponsor profiles.
3. **Investment rails:** eligibility, quotes, escrow, testnet USDC settlement, token holdings, and receipts.
4. **Operating transparency:** reports, expenses, occupancy, maintenance, insurance, valuations, and communications.
5. **Income and ownership rights:** distributions, tax lots, statements, governance, and corporate actions.
6. **Liquidity and scale:** compliant marketplace, redemption queue, anchors, recurring investment, and multi-jurisdiction rules.

This sequencing adds the features investors need to make informed decisions and trust the platform before expanding into more complex market infrastructure.

---

## 29. Innovative Differentiators

The following features can make the platform meaningfully more innovative while preserving its core focus on compliant ownership, income, transparency, and real-world property operations.

### 29.1 AI property intelligence copilot

Add an explainable property-analysis assistant that answers questions using only approved offering data, reports, documents, and operating records.

Capabilities:

- Summarize an offering memorandum and identify missing information.
- Explain how projected yield is calculated.
- Compare actual performance with the approved financial model.
- Highlight changes in occupancy, rent collection, expenses, valuation, and reserves.
- Generate plain-language questions an investor may ask the sponsor.
- Detect unusual reporting patterns for administrator review.
- Produce sponsor-side reporting drafts that require human approval.

Guardrails:

- No autonomous investment recommendations.
- Every answer links to its source document, reporting period, and confidence or data-quality label.
- Models cannot modify financial records, investor eligibility, or blockchain transactions.
- Personal, KYC, and confidential tenant data are excluded from model training and prompts.

### 29.2 Property digital twin

Create a living digital twin for each property that combines approved operational, financial, geospatial, and maintenance data:

- Building systems and major equipment register.
- Floor-plan and unit-level structure without exposing tenant identities.
- Maintenance history and expected replacement dates.
- Utility consumption and efficiency trends.
- Insurance, inspection, and compliance milestones.
- Capital-project timeline.
- Current occupancy and lease-expiry concentration.

The digital twin gives investors a transparent view of property health and gives operators a practical asset-management workspace.

### 29.3 Predictive maintenance and reserve forecasting

Use property age, equipment history, maintenance events, inspection data, and operating expenses to forecast:

- Likely maintenance events.
- Replacement timing for major systems.
- Expected capex requirements.
- Reserve adequacy.
- Budget variance risk.

The system can create an early-warning alert and recommend a reserve adjustment for sponsor review. It must show the source data and must not automatically spend property funds.

### 29.4 Real-world asset proof and proof-of-reserves dashboard

Add a public trust layer that reconciles the digital asset with its supporting records:

- Token supply versus approved offering cap.
- Token supply versus legal ownership records.
- Property-level cash and reserve balances.
- USDC held for pending distributions.
- Debt, encumbrances, and liens where disclosure is permitted.
- Latest appraisal and valuation evidence.
- Insurance coverage and expiry.
- Document hash and approval status.

Use a “last verified” timestamp and a status of verified, pending review, stale, or exception. Never display a “fully backed” claim without a defined methodology and independent review.

### 29.5 Privacy-preserving compliance passport

Allow a verified investor to reuse approved compliance status across eligible offerings without repeatedly uploading the same documents.

Features:

- Reusable KYC/KYB credential.
- Selective disclosure of country, age band, investor category, or accreditation status.
- Consent screen showing the requesting offering and purpose.
- Time-limited verification proofs.
- Revocation and rescreening support.
- On-chain hash or status reference without publishing personal data.

This can later integrate with a decentralized identity module while retaining a conventional compliance-provider fallback.

### 29.6 Programmable ownership rights

Represent different classes of legally approved interests with configurable rights:

- Income-only units.
- Voting units.
- Preferred and ordinary economic classes.
- Sponsor or operator incentive units.
- Restricted employee or community allocation units.
- Time-locked founding allocations.

Each class must display its rights, priority, risk, fees, transfer restrictions, and distribution treatment before purchase. Rights cannot be inferred from a token symbol alone.

### 29.7 Community co-investment circles

Enable groups to organize pooled investments where permitted:

- Create a private investment circle.
- Invite verified members.
- Set contribution targets and deadlines.
- Display each member’s contribution and ownership allocation.
- Define an authorized circle representative or multisignature wallet.
- Vote on circle-level preferences.
- Generate private statements for members.

The platform must prevent unapproved public solicitation, hide member financial information from unauthorized users, and apply the same KYC and offering restrictions to every participant.

### 29.8 Property-specific impact and community returns

Add an impact layer for properties that have measurable community outcomes:

- Affordable-housing units preserved or created.
- Local jobs supported.
- Energy consumption and emissions.
- Accessibility improvements.
- Local supplier spend.
- Community facilities supported.
- Rent stability or tenant-protection measures.

Impact data should be independently sourced where possible, time-stamped, and separated from financial return projections. Investors may filter for impact goals without receiving a misleading “impact score” that hides the underlying measures.

### 29.9 Climate resilience and insurability score

Provide a property climate profile using approved external and property data:

- Flood, wildfire, storm, heat, and drought exposure.
- Historical claims and incident data.
- Building resilience features.
- Insurance availability and premium changes.
- Planned adaptation projects.
- Estimated climate-related capex.

Use the profile for due diligence, reserve planning, insurance discussions, and governance proposals. It must be presented as a risk indicator, not a guarantee of insurability or future performance.

### 29.10 Dynamic distribution preferences

Give investors configurable but controlled payout preferences:

- Cash distribution.
- Reinvestment into the same property.
- Reinvestment into a selected eligible offering.
- Allocation to an emergency or reserve wallet.
- Split between multiple verified wallets or payout methods.
- Local-currency withdrawal through an anchor.

Preferences are evaluated at each distribution snapshot, require confirmation for material changes, and cannot bypass tax, sanctions, or transfer restrictions.

### 29.11 Liquidity windows and sponsor buyback programs

Where legally permitted, sponsors can publish scheduled liquidity programs:

- Buyback window dates.
- Maximum amount available.
- Eligibility and holding-period rules.
- Pricing methodology.
- Pro-rata allocation if requests exceed capacity.
- Settlement and tax treatment.

This creates a structured alternative to pretending every token has continuous liquidity. Buybacks remain subject to available sponsor capital and legal restrictions.

### 29.12 Real-estate asset baskets

Offer diversified baskets of eligible property tokens:

- Residential income basket.
- Commercial property basket.
- Regional basket.
- Climate-resilient basket.
- Affordable-housing basket.

Basket composition, rebalance policy, fees, risks, and voting rights must be transparent. A basket should not be marketed as automatically diversified unless its methodology defines diversification quantitatively.

### 29.13 Property token corporate actions

Support the full lifecycle of a property:

- Capital raise completion.
- Additional issuance with dilution disclosure.
- Token split or consolidation.
- Refinancing.
- Sale or liquidation.
- Merger of legal entities.
- Distribution of sale proceeds.
- Token retirement.

Corporate actions require a notice period, investor impact preview, governance or legal approval as applicable, and an immutable event record.

### 29.14 On-chain reputation for sponsors and operators

Create a reputation profile based on verifiable operating behavior:

- Report timeliness.
- Distribution timeliness.
- Reconciliation accuracy.
- Maintenance response.
- Disclosure completeness.
- Resolved incident history.
- Investor communication response time.

Avoid a single opaque score. Show the component metrics, time range, data source, and unresolved exceptions.

### 29.15 Open property data room and contribution marketplace

Allow approved third parties to provide useful property services:

- Independent appraisal.
- Inspection.
- Energy audit.
- Legal review.
- Insurance quote.
- Property-management service.
- Maintenance vendor quote.

Sponsors can request bids; vendors submit proposals; approved work and evidence are recorded against the property. Any referral or service fee must be disclosed.

### 29.16 Verifiable investor voting with delegated mandates

Upgrade governance with:

- Vote-by-category permissions.
- Delegated mandates limited to specific properties or proposal types.
- Public proposal templates.
- Quorum simulation before proposal submission.
- Conflict-of-interest declarations.
- Anonymous or privacy-preserving vote aggregation where legally and technically appropriate.
- Automatic publication of the final result and execution transaction.

### 29.17 Local-language and voice-first investing

For broader access, add:

- Localized property summaries and risk explanations.
- Voice navigation for portfolio and distribution status.
- Read-aloud support for offering documents.
- Low-literacy explanations of ownership and fees.
- SMS notifications for distribution and support events.
- Assisted onboarding with human review.

Voice interfaces must require explicit confirmation before any investment, wallet, or withdrawal action.

### 29.18 Property data marketplace and developer API

Offer permissioned APIs for approved partners to build:

- Property discovery tools.
- Sponsor dashboards.
- Accountant and tax workflows.
- Portfolio reporting.
- Impact reporting.
- Insurance and climate analysis.

Capabilities:

- OAuth or scoped API keys.
- Read-only and write scopes.
- Per-offering data permissions.
- Webhook subscriptions.
- Rate limits and usage monitoring.
- Investor consent for personal portfolio data.

### 29.19 Portfolio stress lab

Provide a visual stress-testing workspace that lets investors and sponsors model:

- Vacancy increase.
- Rent collection decline.
- Unexpected capex.
- Interest-rate changes.
- Currency depreciation.
- Insurance premium increase.
- Delayed distribution.
- Property sale below valuation.

The stress lab must clearly label results as hypothetical and should show which assumptions drive the largest change.

### 29.20 Trust center and verifiable platform claims

Create a public trust center with:

- Smart-contract addresses and deployment networks.
- Audit reports and remediation status.
- Platform fee schedule.
- Asset authorization policy.
- Distribution methodology.
- Data retention and privacy policy.
- Proof-of-reserves methodology.
- Service-provider list.
- Incident history.
- Security contact and responsible-disclosure process.

---

## 30. Innovative Feature UI Additions

### Investor overview

Add:

- “What changed?” activity summary since the last login.
- Portfolio health indicators with expandable explanations.
- Distribution runway and next action card.
- Watchlist movement panel.
- Personalized learning recommendations based on unread concepts, not trading behavior.

### Property detail page

Add:

- “Ask about this property” AI panel with citations to approved data.
- Digital twin preview.
- Property health timeline.
- Climate and insurability panel.
- Proof-of-reserves and evidence panel.
- Scenario slider for occupancy, rent, and capex.
- Community impact panel.
- Sponsor transparency panel.

### Sponsor console

Add:

- Underwriting model workspace.
- Forecast-versus-actual variance panel.
- Reserve forecast.
- Predictive maintenance alerts.
- Investor sentiment and unanswered-question queue.
- Corporate-action planner.
- Evidence completeness checklist.

### Governance

Add:

- Proposal impact simulator.
- Delegation and mandate manager.
- Conflict-of-interest disclosure field.
- Quorum forecast.
- Before-and-after property financial model.

---

## 31. Innovative Architecture Additions

### AI and data intelligence layer

- Retrieval-augmented analysis over approved documents and reporting data.
- Separate tenant, sponsor, investor, and public data boundaries.
- Source citations and document-version references for generated explanations.
- Human approval queue for all generated sponsor communications or anomaly alerts.
- Model monitoring for hallucinations, stale data, and unsupported claims.

### Digital-twin data layer

- Time-series database for energy, occupancy, maintenance, and operating metrics.
- Geospatial database for permitted location and climate overlays.
- Event-driven ingestion for reports, inspections, sensors, and approved vendor data.
- Data-quality service that scores completeness, freshness, and source reliability.

### Privacy-preserving identity layer

- Verifiable credential adapter.
- Compliance-provider adapter.
- Proof verifier service.
- Consent and revocation registry.
- Policy evaluation service that returns an auditable eligibility decision.

### Trust and evidence layer

- Evidence registry for document hashes and approvals.
- Public proof-of-reserves presentation service.
- Independent attestation ingestion.
- Reconciliation and exception workflow.
- Signed report snapshots for investors and auditors.

---

## 32. Additional Data Model Entities

```text
AiInsight
AiSourceCitation
DigitalTwin
BuildingSystem
EquipmentAsset
MaintenanceForecast
ReserveForecast
EvidenceRecord
ReserveSnapshot
ComplianceCredential
ConsentGrant
OwnershipClass
InvestmentCircle
CircleMember
ImpactMetric
ClimateRiskProfile
DistributionPreference
LiquidityWindow
BuybackRequest
AssetBasket
BasketComponent
CorporateAction
SponsorReputationMetric
ServiceProvider
ServiceBid
DelegatedMandate
ScenarioModel
ApiClient
ApiScope
TrustCenterDocument
```

---

## 33. Additional API and Event Requirements

```text
POST   /api/ai/property-questions
GET    /api/properties/:id/evidence
GET    /api/properties/:id/digital-twin
GET    /api/properties/:id/climate-profile
GET    /api/properties/:id/impact
POST   /api/properties/:id/scenarios
GET    /api/properties/:id/reserve-forecast
GET    /api/sponsors/:id/reputation
POST   /api/investment-circles
POST   /api/investment-circles/:id/invitations
POST   /api/distributions/preferences
GET    /api/liquidity-windows
POST   /api/liquidity-windows/:id/requests
GET    /api/baskets
GET    /api/baskets/:id/components
POST   /api/corporate-actions/:id/acknowledge
POST   /api/governance/mandates
GET    /api/trust-center
POST   /api/developer-apps
POST   /api/webhooks/subscriptions
```

New event types:

- `property.report.published`
- `property.health.changed`
- `maintenance.forecast.created`
- `reserve.threshold_breached`
- `evidence.record.updated`
- `corporate_action.announced`
- `liquidity_window.opened`
- `buyback.requested`
- `distribution.preference.updated`
- `governance.mandate.created`
- `ai.insight.generated`
- `ai.insight.flagged_for_review`

---

## 34. Innovation Prioritization

### Highest-value innovations for the first public version

1. Property comparison and scenario planning.
2. Proof-of-reserves and evidence transparency.
3. Property health scorecard and investor reporting feed.
4. Privacy-preserving reusable compliance.
5. AI property intelligence with source citations.
6. Digital wallet security and transaction safeguards.

### Strong second-wave innovations

1. Predictive maintenance and reserve forecasting.
2. Climate resilience and insurability profiles.
3. Dynamic distribution preferences.
4. Sponsor reputation metrics.
5. Structured liquidity windows and buybacks.
6. Corporate-action lifecycle management.

### Advanced ecosystem innovations

1. Asset baskets.
2. Community co-investment circles.
3. Developer data marketplace.
4. Open property service marketplace.
5. Privacy-preserving governance.
6. Cross-project identity, insurance, and supply-chain modules.

The recommended principle is to prioritize innovations that improve **trust, decision quality, operational transparency, and safety** before adding financial complexity. The platform should feel like a better real-estate ownership system first and a blockchain marketplace second.