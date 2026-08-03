import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatUsdc, formatDate, formatPct } from "@/lib/money";
import { Card, CardBody, CardHeader, StatusBadge, Table, Td, Th, EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function ConsolePage() {
  const user = await requireRole("SPONSOR", "ADMIN");

  const sponsor = user.role === "SPONSOR"
    ? await prisma.sponsor.findFirst({ where: { userId: user.id } })
    : await prisma.sponsor.findFirst();

  const properties = sponsor
    ? await prisma.property.findMany({
        where: { sponsorId: sponsor.id },
        include: { offering: true },
        orderBy: { createdAt: "desc" },
      })
    : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Sponsor console</h1>
          <p className="text-sm text-zinc-600">
            {sponsor ? `${sponsor.name} · ${sponsor.legalEntity}` : "No sponsor profile"}
          </p>
        </div>
        <Link
          href="/console/properties/new"
          className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          + New offering
        </Link>
      </div>

      <Card>
        <CardHeader title="Offerings" subtitle="Create, manage, and report on your properties" />
        <CardBody className="p-0">
          {properties.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No offerings yet"
                body="Create your first offering with the wizard."
                action={
                  <Link href="/console/properties/new" className="text-sm font-semibold text-emerald-700 hover:underline">
                    Create offering →
                  </Link>
                }
              />
            </div>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Property</Th>
                  <Th>Status</Th>
                  <Th>Raised</Th>
                  <Th>Target</Th>
                  <Th>Yield</Th>
                  <Th>Created</Th>
                  <Th></Th>
                </tr>
              </thead>
              <tbody>
                {properties.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50">
                    <Td className="font-medium text-zinc-900">{p.name}</Td>
                    <Td><StatusBadge status={p.status} /></Td>
                    <Td>{formatUsdc(p.raisedStroops)}</Td>
                    <Td>{formatUsdc(p.targetRaiseStroops)}</Td>
                    <Td>{formatPct(p.projectedYieldPct)}</Td>
                    <Td>{formatDate(p.createdAt)}</Td>
                    <Td className="text-right">
                      <Link
                        href={`/console/properties/${p.id}/overview`}
                        className="text-sm font-medium text-emerald-700 hover:underline"
                      >
                        Manage →
                      </Link>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
