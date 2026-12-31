import { WhatsAppConsentForm } from "@/components/dashboard/whatsapp-consent-form";
import { db } from "@/lib/db";
import { requireEnquiryStaff } from "@/lib/enquiry-access";
import { enquiryScope, isFinance } from "@/lib/enquiry-workflow";
import { Fold } from "@/components/dashboard/dash-ui";
import { OperationsForm } from "@/components/dashboard/operations-form";
export async function ClientAccessWorkspace({
  reference,
}: {
  reference: string;
}) {
  const actor = await requireEnquiryStaff();
  if (isFinance(actor)) return null;
  const e = await db.enquiry.findFirst({
    where: { reference, ...enquiryScope(actor) },
    select: { id: true, ownerId: true },
  });
  if (
    !e ||
    (actor.role !== "ADMIN" &&
      (actor.staffRole !== "SALES" || e.ownerId !== actor.id))
  )
    return null;
  const grants = await db.clientCaseAccess.findMany({
    where: { enquiryId: e.id },
    include: { user: { select: { email: true } } },
  });
  const evidence = {
    name: "evidence",
    label:
      "How did you check it is really them, and what did they agree to? (at least 20 characters, no ID copies)",
    type: "textarea",
    required: true,
  };
  return (
    <Fold title="Let the client follow this online" description="Share the request with their website account, and WhatsApp updates">
      <p className="mb-3 max-w-[65ch] text-sm text-[var(--ink-muted)]">
        First check it is really them, by calling or writing to a number or
        address you already know. A matching email address is not enough. If you
        let them accept quotes, their yes is binding.
      </p>
      <OperationsForm
        title="Share with their account"
        hidden={{ command: "CLIENT_ACCESS", reference, version: -1 }}
        fields={[
          {
            name: "email",
            label: "Email they sign in with",
            type: "email",
            required: true,
          },
          {
            name: "active",
            label: "They can see this request",
            type: "checkbox",
            value: "true",
          },
          {
            name: "canAccept",
            label: "They can accept quotes online",
            type: "checkbox",
          },
          evidence,
        ]}
      />
      {grants.map((g) => (
        <OperationsForm
          key={`${g.id}-${g.version}`}
          title={`${g.user.email} · ${g.active ? "can see this" : "no longer shared"}`}
          hidden={{
            command: "CLIENT_ACCESS",
            reference,
            email: g.user.email,
            version: g.version,
          }}
          fields={[
            {
              name: "active",
              label: "They can see this request",
              type: "checkbox",
              value: String(g.active),
            },
            {
              name: "canAccept",
              label: "They can accept quotes online",
              type: "checkbox",
              value: String(g.canAccept),
            },
            evidence,
          ]}
        />
      ))}
      <WhatsAppConsentForm reference={reference} />
    </Fold>
  );
}
