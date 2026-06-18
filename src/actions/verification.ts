"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

/**
 * MVP stand-in for a KYC provider. The real flow calls a provider (e.g. Sumsub,
 * Persona) and receives a signed webhook; here we simulate an instant approval
 * so the closed-loop demo can proceed.
 */
export async function runMockKyc(): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();
  await prisma.user.update({
    where: { id: user.id },
    data: { kycStatus: "APPROVED", kycProviderRef: `mock-${user.id.slice(0, 8)}` },
  });
  await logAudit(user.id, user.email, "verification.approved", "User", user.id, {
    provider: "mock",
  });
  revalidatePath("/app/verification");
  revalidatePath("/app/overview");
  return { ok: true };
}
