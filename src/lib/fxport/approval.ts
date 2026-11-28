import "server-only";
import { db } from "@/lib/db";

export const FXPORT_APPROVAL_ENTITY = "flight-provider:fxport:production";
export const FXPORT_APPROVED = "FXPORT_PRODUCTION_APPROVED";
export const FXPORT_DISABLED = "FXPORT_PRODUCTION_DISABLED";

export async function isFxportProductionApproved() {
  const audit = await db.operationsAudit.findFirst({
    where: { entityId: FXPORT_APPROVAL_ENTITY, action: { in: [FXPORT_APPROVED, FXPORT_DISABLED] } },
    select: { action: true }, orderBy: { createdAt: "desc" },
  });
  return audit?.action === FXPORT_APPROVED;
}
