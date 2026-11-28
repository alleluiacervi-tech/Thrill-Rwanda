import { PageShell } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import s from "@/components/booking/flight-shop.module.css";

export default function LoadingFlights() {
  return <PageShell><section className={s.page}><Container>
    <p role="status">Checking fares with the airlines…</p>
    {[0, 1, 2].map(n => <div key={n} className={s.skeleton} aria-hidden />)}
  </Container></section></PageShell>;
}
