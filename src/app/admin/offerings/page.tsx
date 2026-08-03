import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatUsdc, formatDate } from "@/lib/money";
import { Card, CardBody, CardHeader, StatusBadge, Table, Td, Th } from "@/components/ui";
import { ApproveButtons } from "@/components/forms/action-buttons";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin — Offerings" };

export default async function AdminOfferingsPage() {
  await requireRole("ADMIN");

  const properties = await prisma.property.findMany({
    where: { status: { in: ["UNDER_REVIEW", "DRAFT", "OPEN", "FULLY_FUNDED", "OPERATING", "PAUSED"] } },
    include: { offering: true, sponsor: true },
    orderBy: { createdAt: "desc" },
  });

  const reviewQueue = properties.filter((p) => p.status === "UNDER_REVIEW");
  const other = properties.filter((p) => p.status !== "UNDER_REVIEW");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Admin — Offering review</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Approve offerings to open them for investment. Approval is recorded in the
        audit log and requires admin authorization.
      </p>

      <Card className="mt-6">
        <CardHeader
          title="Review queue"
          subtitle={`${reviewQueue.length} offering(s) awaiting approval`}
        />
        <CardBody className="p-0">
          {reviewQueue.length === 0 ? (
            <div className="p-5 text-sm text-zinc-500">Nothing awaiting review.</div>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Property</Th>
                  <Th>Sponsor</Th>
                  <Th>Target raise</Th>
                  <Th>Unit price</Th>
                  <Th>Submitted</Th>
                  <Th></Th>
                </tr>
              </thead>
              <tbody>
                {reviewQueue.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50">
                    <Td className="font-medium text-zinc-900">{p.name}</Td>
                    <Td>{p.sponsor?.name ?? "—"}</Td>
                    <Td>{formatUsdc(p.targetRaiseStroops)}</Td>
                    <Td>{formatUsdc(p.unitPriceStroops)}</Td>
                    <Td>{formatDate(p.createdAt)}</Td>
                    <Td className="text-right">
                      <ApproveButtons propertyId={p.id} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </CardBody>
      </Card>

      <Card className="mt-6">
        <CardHeader title="All offerings" />
        <CardBody className="p-0">
          {other.length === 0 ? (
            <div className="p-5 text-sm text-zinc-500">No other offerings.</div>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Property</Th>
                  <Th>Status</Th>
                  <Th>Raised</Th>
                  <Th>Target</Th>
                  <Th>Holders</Th>
                  <Th></Th>
                </tr>
              </thead>
              <tbody>
                {other.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50">
                    <Td className="font-medium text-zinc-900">{p.name}</Td>
                    <Td><StatusBadge status={p.status} /></Td>
                    <Td>{formatUsdc(p.raisedStroops)}</Td>
                    <Td>{formatUsdc(p.targetRaiseStroops)}</Td>
                    <Td>—</Td>
                    <Td className="text-right">
                      <Link
                        href={`/console/properties/${p.id}/overview`}
                        className="text-sm font-medium text-emerald-700 hover:underline"
                      >
                        View →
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
