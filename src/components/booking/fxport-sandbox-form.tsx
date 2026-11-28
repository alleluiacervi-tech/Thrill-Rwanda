"use client";

import { useActionState } from "react";
import { testFxportBooking } from "@/app/actions/fxport-sandbox";
import s from "./flight-shop.module.css";

export function FxportSandboxForm({ offerId, holdable }: { offerId: string; holdable: boolean }) {
  const [status, action, pending] = useActionState(testFxportBooking.bind(null, offerId), "");
  const buttons = [["issue", "Issue test ticket"], ...(holdable ? [["hold", "Create test hold"], ["pay", "Pay test hold"], ["cancel", "Release test hold"]] : []), ["check", "Check status"]];
  return <form action={action} className={s.panel}>
    <p className={s.panelTitle}>FX-Port sandbox booking</p>
    <p>Use a fare for one adult. The test uses fictional traveller details and the FX-Port sandbox.</p>
    <div className="flex flex-wrap gap-2">{buttons.map(([id, label]) => <button type="submit" className={s.secondary} key={id} name="operation" value={id} disabled={pending}>{label}</button>)}</div>
    <p role="status">{pending ? "Waiting for FX-Port…" : status}</p>
  </form>;
}
