import { Card, CardBody } from "@/components/ui";

export const metadata = { title: "Learn" };

const glossary = [
  { term: "Token", def: "A digital record of your economic interest in a property-owning entity." },
  { term: "NAV", def: "Net asset value — the estimated value of the property minus liabilities." },
  { term: "Yield", def: "Projected annual income as a percentage of your invested capital. A projection, not a guarantee." },
  { term: "Occupancy", def: "The share of rentable units currently leased." },
  { term: "Cap rate", def: "Net operating income divided by property value — a measure of return independent of financing." },
  { term: "Lockup", def: "A period during which you may not transfer your tokens." },
  { term: "USDC", def: "A USD-pegged stablecoin used for settlement on Stellar." },
  { term: "Soroban", def: "Stellar's smart-contract platform, used for tokens, distributions, and governance." },
];

const risks = [
  "You can lose some or all of your invested principal.",
  "Real estate is illiquid; there is no guarantee you can sell your tokens.",
  "Valuations are estimates and may not reflect market reality.",
  "Distributions depend on property income and are not guaranteed.",
  "Smart contracts, wallets, oracles, and anchors carry technology risk.",
];

export default function LearnPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Learn</h1>
      <p className="mt-2 text-sm leading-6 text-zinc-600">
        Plain-language explanations of the concepts behind fractional real-estate
        investing on Stellar. This is educational content, not investment advice.
      </p>

      <Card className="mt-8">
        <CardBody>
          <h2 className="mb-3 font-semibold text-zinc-900">Glossary</h2>
          <dl className="space-y-3">
            {glossary.map((g) => (
              <div key={g.term}>
                <dt className="text-sm font-semibold text-emerald-800">{g.term}</dt>
                <dd className="text-sm text-zinc-600">{g.def}</dd>
              </div>
            ))}
          </dl>
        </CardBody>
      </Card>

      <Card className="mt-6">
        <CardBody>
          <h2 className="mb-3 font-semibold text-zinc-900">Key risks</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm text-zinc-700">
            {risks.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </CardBody>
      </Card>
    </div>
  );
}
