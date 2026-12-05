"use server";

import { saveEnquiry, EnquirySubmissionError } from "@/lib/flight-enquiries";
import { monthLabel, quickAskSchema, type QuickAskState } from "@/lib/quick-ask";
import { publicPreviewAllowed } from "@/lib/soft-launch";

export async function submitQuickAsk(_previous: QuickAskState, form: FormData): Promise<QuickAskState> {
  const parsed = quickAskSchema.safeParse({ ...Object.fromEntries(form), consent: form.get("consent") === "on" });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors };
  }
  if (!(await publicPreviewAllowed()))
    return { status: "error", message: "This private preview accepts requests from invited accounts only." };
  const v = parsed.data;
  const when = monthLabel(v.month);
  try {
    const { reference } = await saveEnquiry({
      submissionKey: v.submissionKey,
      name: v.name,
      phone: v.replyChannel === "WHATSAPP" ? v.contact : "",
      email: v.replyChannel === "EMAIL" ? v.contact.toLowerCase() : "",
      replyChannel: v.replyChannel,
      service: v.service,
      source: "WEBSITE",
      details: {
        quickRequest: true,
        ...(v.journey ? { journey: v.journey } : {}),
        subject: v.subject,
        travelMonth: when,
        partySize: v.travellers,
        ...(v.residency ? { residency: v.residency } : {}),
        message: `Quick request: ${v.subject}, ${when}, ${v.travellers} ${v.travellers === 1 ? "traveller" : "travellers"}. Reply by ${v.replyChannel === "WHATSAPP" ? "WhatsApp" : "email"}.`,
        context: v.page,
      },
      consentVersion: "quick-ask-v1",
      consentText: "I agree to be contacted about this request, as described in the privacy notice.",
    });
    return { status: "success", reference };
  } catch (error) {
    return {
      status: "error",
      message:
        error instanceof EnquirySubmissionError
          ? error.message
          : "We could not confirm your request was saved. Try again; retries never create duplicates.",
    };
  }
}
