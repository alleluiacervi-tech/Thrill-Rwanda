import "server-only";
import { db } from "@/lib/db";
import { isTemberaLength, lengthRule } from "@/lib/tembera";

/**
 * Why a trip may not be saved under Tembera i Wacu, or null when it may:
 * the length must be one of the three, and each length is one product.
 */
export async function temberaRefusal(collection: string | null, durationDays: number, exceptId?: string) {
  if (collection !== "TEMBERA") return null;
  if (!isTemberaLength(durationDays)) return lengthRule;
  const twin = await db.tour.findFirst({
    where: { collection: "TEMBERA", durationDays, ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { name: true },
  });
  return twin ? `There is already a ${durationDays}-day Tembera i Wacu trip (${twin.name}). Edit that one instead.` : null;
}
