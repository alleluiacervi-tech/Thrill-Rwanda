import { randomUUID } from "node:crypto";
import { ABOUT_CONTEXT } from "@/lib/journey-requests";
import { ServiceEnquiryForm } from "@/components/booking/service-enquiry-form";
export function CorporateRateForm({ className }: { className?: string }) {
  return (
    <ServiceEnquiryForm
      submissionKey={randomUUID()}
      journey="GROUP"
      about="company"
      context={ABOUT_CONTEXT.company}
      className={className}
    />
  );
}
