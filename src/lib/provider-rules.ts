import type { Prisma } from "@/generated/prisma/client";

/**
 * What makes a provider "live": verified, and either managed by the desk
 * (no login) or owned by an account that is still active. Used wherever a
 * listing is shown or booked, so a managed provider is never treated as a
 * deactivated one.
 */
export const LIVE_PROVIDER: Prisma.ProviderWhereInput = {
  status: "VERIFIED",
  OR: [{ userId: null }, { user: { isActive: true } }],
};

/** A provider the Thrill Rwanda desk runs on the partner's behalf: no login of their own. */
export const isManaged = (provider: { userId: string | null }) => provider.userId === null;
