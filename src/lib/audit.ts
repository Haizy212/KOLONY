import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/** Record an audit event for privileged or financial mutations. */
export async function logAudit(
  actorId: string | null,
  actorEmail: string | null,
  action: string,
  targetType?: string,
  targetId?: string,
  detail?: Record<string, unknown>
): Promise<void> {
  await prisma.auditEvent.create({
    data: {
      actorId,
      actorEmail,
      action,
      targetType,
      targetId,
      detail: detail as Prisma.InputJsonValue | undefined,
    },
  });
}
