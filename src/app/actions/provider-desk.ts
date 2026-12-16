"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { accessRefusal } from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { refreshPublicCatalogue } from "@/lib/catalogue";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { slugify } from "@/lib/utils";

/**
 * Providers the Thrill Rwanda desk runs itself.
 *
 * Most partners (a lodge, a car company, a guide) never sign in: the desk
 * keeps their listings, calendar and contacts. An administrator creates
 * them here, verified at once, from the providers page or straight from a
 * listing form. A login can be attached later if a partner wants their own
 * dashboard.
 */

export type ProviderOptionResult =
  | { status: "ok"; provider: { id: string; businessName: string; kind: "CAR" | "HOTEL" | "TOUR" } }
  | { status: "error"; message: string; fieldErrors?: Record<string, string> };

export type ProviderDeskState = { status: "idle" | "ok" | "error"; message?: string; id?: string };

const KIND = z.enum(["TOUR", "HOTEL", "CAR"]);
const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal("")).transform((v) => v || null);

const detailsSchema = z.object({
  businessName: z.string().trim().min(2, "Enter the business name").max(160),
  kinds: z.array(KIND).min(1, "Choose what they provide"),
  contactName: optionalText(120),
  contactEmail: z
    .string()
    .trim()
    .max(200)
    .optional()
    .or(z.literal(""))
    .refine((v) => !v || z.email().safeParse(v).success, "Enter a valid email address")
    .transform((v) => v || null),
  phone: optionalText(40),
  city: optionalText(80),
  address: optionalText(200),
  taxId: optionalText(40),
  licenceNumber: optionalText(60),
  about: optionalText(2000),
});

type Details = z.infer<typeof detailsSchema>;

function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[String(issue.path[0] ?? "form")] ??= issue.message;
  return out;
}

async function uniqueProviderSlug(name: string, exceptId?: string) {
  const base = slugify(name) || "provider";
  for (let i = 1; i < 60; i++) {
    const slug = i === 1 ? base : `${base}-${i}`;
    const taken = await db.provider.findFirst({ where: { slug, ...(exceptId ? { id: { not: exceptId } } : {}) }, select: { id: true } });
    if (!taken) return slug;
  }
  return `${base}-${Date.now()}`;
}

/** Another provider already trading under this name, so the desk picks it instead of making a twin. */
async function sameName(name: string, exceptId?: string) {
  return db.provider.findFirst({
    where: { businessName: { equals: name, mode: "insensitive" }, ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { id: true, businessName: true },
  });
}

function refreshProviders(id?: string) {
  revalidatePath("/admin/providers");
  if (id) revalidatePath(`/admin/providers/${id}`);
  revalidatePath("/admin/listings");
}

async function create(adminId: string, d: Details) {
  const provider = await db.provider.create({
    data: {
      businessName: d.businessName,
      slug: await uniqueProviderSlug(d.businessName),
      kind: d.kinds[0]!,
      kinds: d.kinds,
      contactName: d.contactName,
      contactEmail: d.contactEmail,
      phone: d.phone,
      city: d.city,
      address: d.address,
      taxId: d.taxId,
      licenceNumber: d.licenceNumber,
      about: d.about,
      // The desk vouches for a partner it adds itself; there is no application to review.
      status: "VERIFIED",
      verifiedAt: new Date(),
    },
    select: { id: true, businessName: true, kind: true },
  });
  await logActivity(adminId, {
    action: "provider.create",
    area: "Providers",
    target: provider.businessName,
    targetId: provider.id,
    summary: `Added ${provider.businessName} as a provider managed by the desk (${d.kinds.map((k) => k.toLowerCase()).join(", ")})`,
    changes: { kinds: d.kinds, managed: true },
  });
  refreshProviders(provider.id);
  return provider;
}

/**
 * Called from the listing forms' "New provider" panel, which sits inside
 * another form and so cannot submit one of its own: it passes a plain object.
 */
export async function createProviderInline(input: {
  businessName: string;
  kinds: string[];
  contactName?: string;
  contactEmail?: string;
  phone?: string;
  city?: string;
}): Promise<ProviderOptionResult> {
  const admin = await requireAdmin("/admin/providers");
  const parsed = detailsSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }
  const twin = await sameName(parsed.data.businessName);
  if (twin) {
    return {
      status: "error",
      message: `${twin.businessName} is already a provider. Choose it from the list, or give its categories this kind on the providers page.`,
      fieldErrors: { businessName: "Already a provider" },
    };
  }
  try {
    const provider = await create(admin.id, parsed.data);
    return { status: "ok", provider };
  } catch (err) {
    console.error("[providers] inline create failed", err);
    return { status: "error", message: "We couldn't save that provider. Nothing was created." };
  }
}

function readDetails(form: FormData) {
  return detailsSchema.safeParse({
    businessName: form.get("businessName"),
    kinds: form.getAll("kinds").map(String),
    contactName: form.get("contactName") ?? "",
    contactEmail: form.get("contactEmail") ?? "",
    phone: form.get("phone") ?? "",
    city: form.get("city") ?? "",
    address: form.get("address") ?? "",
    taxId: form.get("taxId") ?? "",
    licenceNumber: form.get("licenceNumber") ?? "",
    about: form.get("about") ?? "",
  });
}

/** The full "Add a provider" page. */
export async function createProvider(_prev: ProviderDeskState, form: FormData): Promise<ProviderDeskState> {
  const admin = await requireAdmin("/admin/providers/new");
  const parsed = readDetails(form);
  if (!parsed.success) return { status: "error", message: Object.values(fieldErrors(parsed.error))[0] ?? "Check the details." };
  const twin = await sameName(parsed.data.businessName);
  if (twin) return { status: "error", message: `${twin.businessName} is already a provider. Open it from the providers list instead.` };
  try {
    const provider = await create(admin.id, parsed.data);
    return { status: "ok", message: `${provider.businessName} added.`, id: provider.id };
  } catch (err) {
    console.error("[providers] create failed", err);
    return { status: "error", message: "We couldn't save that provider. Nothing was created." };
  }
}

/** Edits a provider's business details and categories, managed or not. */
export async function updateProviderDetails(_prev: ProviderDeskState, form: FormData): Promise<ProviderDeskState> {
  const admin = await requireAdmin("/admin/providers");
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { status: "error", message: "That provider reference isn't valid. Reload the page." };
  const parsed = readDetails(form);
  if (!parsed.success) return { status: "error", message: Object.values(fieldErrors(parsed.error))[0] ?? "Check the details." };
  const d = parsed.data;
  const twin = await sameName(d.businessName, id.data);
  if (twin) return { status: "error", message: `Another provider is already called ${twin.businessName}.` };

  const before = await db.provider.findUnique({ where: { id: id.data }, select: { businessName: true, slug: true } });
  if (!before) return { status: "error", message: "That provider no longer exists." };

  await db.provider.update({
    where: { id: id.data },
    data: {
      businessName: d.businessName,
      ...(before.businessName !== d.businessName ? { slug: await uniqueProviderSlug(d.businessName, id.data) } : {}),
      kind: d.kinds[0]!,
      kinds: d.kinds,
      contactName: d.contactName,
      contactEmail: d.contactEmail,
      phone: d.phone,
      city: d.city,
      address: d.address,
      taxId: d.taxId,
      licenceNumber: d.licenceNumber,
      about: d.about,
    },
  });
  await logActivity(admin.id, {
    action: "provider.update",
    area: "Providers",
    target: d.businessName,
    targetId: id.data,
    summary: `Updated ${d.businessName}'s details`,
    changes: { kinds: d.kinds },
  });
  refreshProviders(id.data);
  // The business name shows on listing pages ("Operated by …").
  refreshPublicCatalogue();
  return { status: "ok", message: "Details saved." };
}

/**
 * Gives a managed provider their own dashboard by attaching an existing
 * account (they sign up on the site first). Changes that person's access,
 * so the same rule as any role change applies: super admins only.
 */
export async function linkProviderLogin(_prev: ProviderDeskState, form: FormData): Promise<ProviderDeskState> {
  const admin = await requireAdmin("/admin/providers");
  const parsed = z
    .object({ id: z.uuid(), email: z.email("Enter the email they signed up with").transform((v) => v.trim().toLowerCase()) })
    .safeParse({ id: form.get("id"), email: String(form.get("email") ?? "").trim() });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the email." };

  const [provider, user, actor] = await Promise.all([
    db.provider.findUnique({ where: { id: parsed.data.id }, select: { id: true, userId: true, businessName: true } }),
    db.user.findFirst({
      where: { email: { equals: parsed.data.email, mode: "insensitive" } },
      select: { id: true, fullName: true, role: true, staffRole: true, isSuperAdmin: true, isActive: true, provider: { select: { id: true } } },
    }),
    db.user.findUnique({ where: { id: admin.id }, select: { id: true, role: true, staffRole: true, isSuperAdmin: true } }),
  ]);
  if (!provider) return { status: "error", message: "That provider no longer exists." };
  if (provider.userId) return { status: "error", message: `${provider.businessName} already has a login.` };
  if (!user) return { status: "error", message: "No account uses that email. Ask them to sign up on the website first, then try again." };
  if (user.provider) return { status: "error", message: `${user.fullName} already runs another provider.` };
  if (!user.isActive) return { status: "error", message: "That account is deactivated. Reactivate it first." };
  if (user.role === "ADMIN" || user.staffRole) return { status: "error", message: "That is a team account. Use a separate account for the partner." };

  const othersSuper = await db.user.count({ where: { role: "ADMIN", isSuperAdmin: true, isActive: true, id: { not: user.id } } });
  const refusal = actor && accessRefusal(actor, user, { kind: "role", role: "PROVIDER" }, othersSuper);
  if (!actor || refusal) return { status: "error", message: refusal || "Only a super admin can give a partner their own login." };

  await db.$transaction([
    db.provider.update({ where: { id: provider.id }, data: { userId: user.id } }),
    db.user.update({ where: { id: user.id }, data: { role: "PROVIDER" } }),
  ]);
  await logActivity(admin.id, {
    action: "access.role",
    area: "Access",
    target: user.fullName,
    targetId: user.id,
    summary: `Gave ${user.fullName} the login for ${provider.businessName}`,
    changes: { provider: provider.businessName },
  });
  refreshProviders(provider.id);
  revalidatePath("/admin/users");
  return { status: "ok", message: `${user.fullName} can now sign in to ${provider.businessName}'s dashboard.` };
}

const ownerSchema = z.object({
  kind: z.enum(["TOUR", "HOTEL", "VEHICLE"]),
  id: z.uuid(),
  providerId: z.uuid("Choose the new provider"),
});

const CATEGORY = { TOUR: "TOUR", HOTEL: "HOTEL", VEHICLE: "CAR" } as const;

/**
 * Moves a listing to another provider, for a listing filed under the wrong
 * partner or one a partner has handed over. Bookings already made keep the
 * provider they were made with; only new bookings go to the new one.
 */
export async function changeListingOwner(_prev: ProviderDeskState, form: FormData): Promise<ProviderDeskState> {
  const admin = await requireAdmin("/admin/listings");
  const parsed = ownerSchema.safeParse({ kind: form.get("kind"), id: form.get("id"), providerId: form.get("providerId") });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Choose the new provider." };
  const { kind, id, providerId } = parsed.data;

  const provider = await db.provider.findFirst({
    where: { id: providerId, status: "VERIFIED" },
    select: { id: true, businessName: true, kind: true, kinds: true },
  });
  if (!provider) return { status: "error", message: "That provider isn't verified. Approve them first." };
  const kinds = provider.kinds.length ? provider.kinds : [provider.kind];
  if (!kinds.includes(CATEGORY[kind])) {
    return { status: "error", message: `${provider.businessName} isn't set up for this kind of listing. Add it to what they provide first.` };
  }

  const where = { id };
  const data = { providerId: provider.id };
  const before =
    kind === "TOUR"
      ? await db.tour.findUnique({ where, select: { name: true, provider: { select: { businessName: true } } } })
      : kind === "HOTEL"
        ? await db.hotel.findUnique({ where, select: { name: true, provider: { select: { businessName: true } } } })
        : await db.vehicle
            .findUnique({ where, select: { make: true, model: true, provider: { select: { businessName: true } } } })
            .then((v) => (v ? { name: `${v.make} ${v.model}`, provider: v.provider } : null));
  if (!before) return { status: "error", message: "That listing no longer exists." };

  if (kind === "TOUR") await db.tour.update({ where, data });
  else if (kind === "HOTEL") await db.hotel.update({ where, data });
  else await db.vehicle.update({ where, data });

  await logActivity(admin.id, {
    action: "listing.owner",
    area: "Listings",
    target: before.name,
    targetId: id,
    summary: `Moved ${before.name} from ${before.provider.businessName} to ${provider.businessName}`,
    changes: { from: before.provider.businessName, to: provider.businessName },
  });
  revalidatePath("/admin/listings", "layout");
  revalidatePath("/admin/providers", "layout");
  revalidatePath("/provider/listings");
  refreshPublicCatalogue();
  return { status: "ok", message: `Now listed under ${provider.businessName}.` };
}
