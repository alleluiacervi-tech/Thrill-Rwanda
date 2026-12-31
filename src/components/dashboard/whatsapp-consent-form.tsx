import { db } from "@/lib/db";
import { OperationsForm } from "@/components/dashboard/operations-form";
export async function WhatsAppConsentForm({
  reference,
}: {
  reference: string;
}) {
  const e = await db.enquiry.findUnique({
    where: { reference },
    select: { phone: true, whatsappConsent: true },
  });
  if (!e) return null;
  const c = e.whatsappConsent;
  return (
    <OperationsForm
      key={`${c?.id}-${c?.version}`}
      title="WhatsApp updates"
      hidden={{
        command: "WHATSAPP_CONSENT",
        reference,
        version: c?.version ?? -1,
      }}
      fields={[
        {
          name: "phone",
          label: "Their WhatsApp number, starting with + and the country code",
          value: c?.phone ?? e.phone,
          required: true,
        },
        {
          name: "active",
          label: "They agreed to receive updates on WhatsApp",
          type: "checkbox",
          value: String(c?.active ?? false),
        },
        {
          name: "evidence",
          label:
            "What did they agree to, when, and how did you check the number? (at least 20 characters)",
          type: "textarea",
          required: true,
        },
      ]}
    />
  );
}
