import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateTime, formatInt } from "@/lib/money";
import { Card, CardBody, CardHeader, EmptyState, StatusBadge } from "@/components/ui";
import {
  ExecuteButton,
  FinalizeButton,
  VoteButtons,
} from "@/components/forms/action-buttons";

export const dynamic = "force-dynamic";

export default async function GovernancePage() {
  const user = await requireUser();

  const holdings = await prisma.holding.findMany({
    where: { userId: user.id },
    include: {
      property: { include: { proposals: { include: { votes: true, proposer: true } } } },
    },
  });

  const proposals = holdings.flatMap((h) =>
    h.property.proposals.map((p) => ({
      proposal: p,
      property: h.property,
      holdingUnits: h.units,
    }))
  );
  proposals.sort((a, b) => b.proposal.createdAt.getTime() - a.proposal.createdAt.getTime());

  const now = new Date();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Governance</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Vote on property decisions. Voting power is proportional to units held at
        the snapshot; passed proposals enter a timelock before execution.
      </p>

      {proposals.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No proposals for your holdings"
            body="When a sponsor submits a proposal on a property you hold, it will appear here."
          />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {proposals.map(({ proposal: p, property, holdingUnits }) => {
            const ended = now > p.votingEndsAt;
            const alreadyVoted = p.votes.some((v) => v.userId === user.id);
            const timelockElapsed = p.timelockEndsAt && now >= p.timelockEndsAt;

            return (
              <Card key={p.id}>
                <CardHeader
                  title={p.title}
                  subtitle={`${property.name} · Proposed by ${p.proposer.email.split("@")[0]}`}
                  action={<StatusBadge status={p.status} />}
                />
                <CardBody>
                  <p className="text-sm leading-6 text-zinc-700">{p.description}</p>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <Stat label="For" value={p.votesForStroops} />
                    <Stat label="Against" value={p.votesAgainstStroops} />
                    <Stat label="Quorum" value={p.quorumStroops} />
                    <Stat label="Voting ends" value={formatDateTime(p.votingEndsAt)} />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-zinc-500">
                      Your voting power: {formatInt(holdingUnits)} units ·{" "}
                      {p.snapshotUnits > 0
                        ? `${Math.round((holdingUnits / p.snapshotUnits) * 100)}% of issued`
                        : "no snapshot"}
                    </div>

                    <div className="flex items-center gap-2">
                      {p.status === "ACTIVE" && !ended ? (
                        <VoteButtons proposalId={p.id} alreadyVoted={alreadyVoted} />
                      ) : null}
                      {p.status === "ACTIVE" && ended ? (
                        <FinalizeButton proposalId={p.id} />
                      ) : null}
                      {p.status === "QUEUED" ? (
                        timelockElapsed ? (
                          user.role === "SPONSOR" || user.role === "ADMIN" ? (
                            <ExecuteButton proposalId={p.id} />
                          ) : (
                            <span className="text-xs text-zinc-500">
                              Queued — awaiting sponsor execution
                            </span>
                          )
                        ) : (
                          <span className="text-xs text-zinc-500">
                            In timelock until {formatDateTime(p.timelockEndsAt)}
                          </span>
                        )
                      ) : null}
                    </div>
                  </div>

                  {p.status === "EXECUTED" && p.txHash ? (
                    <p className="mt-3 font-mono text-xs text-zinc-400">
                      Executed {formatDateTime(p.executedAt)} · {p.txHash.slice(0, 32)}…
                    </p>
                  ) : null}
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      <p className="mt-6 text-xs text-zinc-500">
        <Link href="/learn" className="text-emerald-700 hover:underline">
          Learn how governance works
        </Link>{" "}
        — including quorum, delegation, and timelock rules.
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-zinc-50 px-3 py-2 ring-1 ring-inset ring-zinc-200">
      <p className="text-xs uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-0.5 font-semibold text-zinc-900">{value}</p>
    </div>
  );
}
