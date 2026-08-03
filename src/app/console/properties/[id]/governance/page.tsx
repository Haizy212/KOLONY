import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateTime, formatInt } from "@/lib/money";
import { Card, CardBody, CardHeader, StatusBadge } from "@/components/ui";
import { CreateProposalForm } from "@/components/forms/offering-forms";
import { ExecuteButton, FinalizeButton } from "@/components/forms/action-buttons";

export const dynamic = "force-dynamic";

export default async function SponsorGovernancePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireRole("SPONSOR", "ADMIN");

  const property = await prisma.property.findUnique({
    where: { id },
    include: { proposals: { include: { votes: true }, orderBy: { createdAt: "desc" } } },
  });
  if (!property) notFound();

  const now = new Date();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link
        href={`/console/properties/${property.id}/overview`}
        className="text-sm font-medium text-emerald-700 hover:underline"
      >
        ← {property.name}
      </Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Governance</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Proposals, voting, quorum, and timelock for {property.name}.
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="New proposal"
            subtitle="Voting is open for 5 minutes in this demo build"
          />
          <CardBody>
            <CreateProposalForm propertyId={property.id} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Proposals" />
          <CardBody className="p-0">
            {property.proposals.length === 0 ? (
              <div className="p-5 text-sm text-zinc-500">No proposals yet.</div>
            ) : (
              <ul className="divide-y divide-zinc-100">
                {property.proposals.map((p) => {
                  const ended = now > p.votingEndsAt;
                  const timelockElapsed = p.timelockEndsAt && now >= p.timelockEndsAt;
                  return (
                    <li key={p.id} className="px-5 py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium text-zinc-900">{p.title}</p>
                          <p className="mt-0.5 line-clamp-2 text-xs text-zinc-500">{p.description}</p>
                        </div>
                        <StatusBadge status={p.status} />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                        <span>For: {p.votesForStroops}</span>
                        <span>Against: {p.votesAgainstStroops}</span>
                        <span>Quorum: {p.quorumStroops}</span>
                        <span>{formatInt(p.votes.length)} votes</span>
                        <span>Ends {formatDateTime(p.votingEndsAt)}</span>
                      </div>
                      <div className="mt-2">
                        {p.status === "ACTIVE" && ended ? <FinalizeButton proposalId={p.id} /> : null}
                        {p.status === "QUEUED" && timelockElapsed ? (
                          <ExecuteButton proposalId={p.id} />
                        ) : p.status === "QUEUED" ? (
                          <span className="text-xs text-zinc-500">
                            In timelock until {formatDateTime(p.timelockEndsAt)}
                          </span>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
