import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import { FlightWaiting } from "@/components/booking/flight-waiting";
import s from "@/components/booking/flight-shop.module.css";

export default function LoadingFlights() {
  return <PageShell><section className={s.page}><Container>
    <Suspense fallback={<p role="status">Checking fares with the airlines…</p>}><FlightWaiting /></Suspense>
  </Container></section></PageShell>;
}
