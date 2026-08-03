import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { Card, CardBody, CardHeader } from "@/components/ui";
import { CreateOfferingForm } from "@/components/forms/offering-forms";

export const dynamic = "force-dynamic";

export const metadata = { title: "New offering" };

export default async function NewOfferingPage() {
  await requireRole("SPONSOR", "ADMIN");

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/console" className="text-sm font-medium text-emerald-700 hover:underline">
        ← Console
      </Link>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-900">Create an offering</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Define the property, token economics, and raise. The offering goes to an
        admin for review before it opens.
      </p>

      <Card className="mt-6">
        <CardHeader title="Offering details" subtitle="Step 1 of 1 — MVP wizard" />
        <CardBody>
          <CreateOfferingForm />
        </CardBody>
      </Card>
    </div>
  );
}
