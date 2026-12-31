"use client";

import * as React from "react";
import { saveLetter, type LetterState } from "@/app/actions/newsletter-desk";
import { useFlashAction } from "@/components/dashboard/flash";
import { FormBanner, Labelled, fieldCls } from "@/components/dashboard/listing-fields";
import { Button } from "@/components/ui/button";

export type LetterInitial = { id: string; subject: string; message: string; buttonLabel: string | null; buttonHref: string | null };

export function LetterForm({ letter }: { letter: LetterInitial }) {
  const [state, action, pending] = React.useActionState(useFlashAction(saveLetter), { status: "idle" } as LetterState);
  return (
    <form action={action} onReset={(e) => e.preventDefault()} className="space-y-5">
      <input type="hidden" name="id" value={letter.id} />
      <FormBanner message={state.status === "error" ? state.message : undefined} />
      <Labelled label="Subject" hint="The line people see in their inbox.">
        <input name="subject" required minLength={5} maxLength={120} defaultValue={letter.subject} placeholder="Three new Tembera i Wacu dates" className={fieldCls} />
      </Labelled>
      <Labelled label="Message" hint="Leave an empty line between paragraphs. The logo, our address and the unsubscribe link are added for you.">
        <textarea name="message" required minLength={20} maxLength={10000} rows={12} defaultValue={letter.message} className={fieldCls} />
      </Labelled>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-sm font-semibold">Button (if you want one)</legend>
        <Labelled label="Words on the button">
          <input name="buttonLabel" maxLength={40} defaultValue={letter.buttonLabel ?? ""} placeholder="See the dates" className={fieldCls} />
        </Labelled>
        <Labelled label="Page it opens">
          <input name="buttonHref" maxLength={500} defaultValue={letter.buttonHref ?? ""} placeholder="/tembera-iwacu" className={fieldCls} />
        </Labelled>
      </fieldset>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" name="intent" value="save" variant={letter.id ? "outline" : "accent"} disabled={pending}>{pending ? "Saving…" : "Save draft"}</Button>
        {letter.id ? <Button type="submit" name="intent" value="test" variant="outline" disabled={pending}>Save and send me a test</Button> : null}
      </div>
    </form>
  );
}
