import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardBody, CardHeader, KycBadge } from "@/components/ui";
import { KycButton } from "@/components/forms/action-buttons";

export const dynamic = "force-dynamic";

export default async function VerificationPage() {
  const user = await requireUser();
  const wallet = await prisma.wallet.findFirst({ where: { userId: user.id, isDefault: true } });

  const steps = [
    {
      label: "Account created",
      done: true,
      detail: `${user.email} · ${user.name}`,
    },
    {
      label: "Settlement wallet connected",
      done: !!wallet,
      detail: wallet ? `${wallet.address.slice(0, 14)}…` : "Missing",
    },
    {
      label: "Identity verification (KYC)",
      done: user.kycStatus === "APPROVED",
      detail: user.kycStatus.replaceAll("_", " "),
    },
    {
      label: "Sanctions & jurisdiction screening",
      done: user.kycStatus === "APPROVED",
      detail: user.kycStatus === "APPROVED" ? "Cleared" : "Pending verification",
    },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Verification</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Complete these checks to unlock investing. In this demo build, verification
        is simulated — the real platform integrates a KYC provider with signed
        webhooks and manual review.
      </p>

      <Card className="mt-6">
        <CardHeader
          title="Onboarding checklist"
          action={<KycBadge status={user.kycStatus} />}
        />
        <CardBody className="space-y-3">
          {steps.map((s) => (
            <div
              key={s.label}
              className="flex items-center justify-between gap-3 rounded-lg bg-zinc-50 px-3 py-2.5 ring-1 ring-inset ring-zinc-200"
            >
              <span className="flex items-center gap-2 text-sm text-zinc-800">
                <span className={s.done ? "text-emerald-600" : "text-zinc-400"}>
                  {s.done ? "✓" : "○"}
                </span>
                {s.label}
              </span>
              <span className="text-xs text-zinc-500">{s.detail}</span>
            </div>
          ))}
        </CardBody>
      </Card>

      <Card className="mt-6">
        <CardHeader
          title="Identity verification"
          subtitle="Simulated KYC provider (mock)"
        />
        <CardBody>
          {user.kycStatus === "APPROVED" ? (
            <div className="space-y-2">
              <p className="text-sm text-zinc-600">
                You are verified. You can now invest in eligible offerings.
              </p>
              {user.kycProviderRef ? (
                <p className="font-mono text-xs text-zinc-400">
                  Provider ref: {user.kycProviderRef}
                </p>
              ) : null}
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-zinc-600">
                Submit your details to the mock provider. Approval is instant in
                this build; the real flow performs document capture, sanctions
                screening, and manual review.
              </p>
              <KycButton />
            </div>
          )}
        </CardBody>
      </Card>

      <Card className="mt-6">
        <CardHeader title="Privacy" />
        <CardBody>
          <p className="text-sm leading-6 text-zinc-600">
            Personally identifiable information stays off-chain. Only hashes,
            identifiers, statuses, and necessary events are recorded on the
            ledger. You can request an export or account closure from the
            privacy center in a future release.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
