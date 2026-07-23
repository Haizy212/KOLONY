import { Card, CardBody, CardHeader } from "@/components/ui";

export const metadata = { title: "How it works" };

const steps = [
  {
    title: "Verify",
    body: "Complete identity, sanctions, and jurisdiction checks. Your KYC status gates every restricted action.",
  },
  {
    title: "Connect a wallet",
    body: "A Stellar settlement wallet holds your USDC and your property tokens. In this demo, a mock wallet is created for you.",
  },
  {
    title: "Invest",
    body: "Review a quote, acknowledge disclosures, and pay in USDC. Tokens are minted to your wallet on settlement.",
  },
  {
    title: "Receive income",
    body: "Property income is reconciled into distribution periods. Your proportional share is paid to your wallet in USDC.",
  },
  {
    title: "Govern",
    body: "Vote on property decisions. Your voting power is proportional to units held; passed proposals enter a timelock.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900">How it works</h1>
      <p className="mt-2 text-sm leading-6 text-zinc-600">
        KOLONY tokenizes interests in legally structured property-owning entities
        (normally an SPV). The blockchain token records your digital ownership or
        economic-rights instrument — it does not replace the deed, operating
        agreement, or offering documents, which remain legally controlling.
      </p>

      <div className="mt-8 space-y-4">
        {steps.map((s, i) => (
          <Card key={s.title}>
            <CardBody className="flex gap-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm font-bold text-white">
                {i + 1}
              </span>
              <div>
                <h2 className="font-semibold text-zinc-900">{s.title}</h2>
                <p className="mt-1 text-sm leading-6 text-zinc-600">{s.body}</p>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      <Card className="mt-8">
        <CardHeader title="Key principles" />
        <CardBody>
          <ul className="list-disc space-y-2 pl-5 text-sm text-zinc-700">
            <li>
              <span className="font-medium">Legal truth over token truth</span> — approved
              off-chain records govern the instrument.
            </li>
            <li>
              <span className="font-medium">Compliance before transfer</span> — transfers are
              not valid unless both parties pass configured rules.
            </li>
            <li>
              <span className="font-medium">Explain every number</span> — NAV, yield, fees, and
              distributions show source and timestamp.
            </li>
            <li>
              <span className="font-medium">No false liquidity</span> — lockups, transfer
              windows, and market depth are clearly labeled.
            </li>
          </ul>
        </CardBody>
      </Card>
    </div>
  );
}
