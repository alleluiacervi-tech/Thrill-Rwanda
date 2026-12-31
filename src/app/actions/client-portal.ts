"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/session";
import { acceptClientQuote, requestClientSupport } from "@/lib/client-portal";
import { OperationsError, type OperationsState } from "@/lib/launch-rules";
export async function recordClientAction(
  _state: OperationsState,
  form: FormData,
): Promise<OperationsState> {
  const user = await requireUser("/account/enquiries");
  try {
    const input = Object.fromEntries(form);
    let message = "";
    if (form.get("command") === "ACCEPT") {
      await acceptClientQuote(user.id, {
        ...input,
        checked: form.get("checked") === "on",
      });
      message =
        "You've accepted this quote. Nothing is confirmed yet: we verify your payment first, then the suppliers confirm.";
    } else if (form.get("command") === "SUPPORT") {
      const reference = await requestClientSupport(user.id, input);
      message = `Sent to the desk. Your reference is ${reference}. Nothing has been changed, cancelled or refunded yet.`;
    } else throw new OperationsError("Unknown action");
    revalidatePath("/account/enquiries", "layout");
    revalidatePath("/staff", "layout");
    revalidatePath("/admin", "layout");
    return { status: "ok", message };
  } catch (e) {
    return {
      status: "error",
      message:
        e instanceof OperationsError
          ? e.message
          : e instanceof z.ZodError
            ? e.issues.map((i) => i.message).join("; ")
            : "We couldn't confirm that went through. Reload the page to check before trying again.",
    };
  }
}
