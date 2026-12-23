import Image from "next/image";
import { airlines } from "@/lib/flight-airlines";
import s from "./flight-airlines.module.css";

/*
 * The airlines travellers ask for most, as two slow lanes of small logos
 * passing in opposite directions. Each lane holds its list twice so the loop
 * has no seam; the copy is hidden from screen readers. Hover or keyboard focus
 * pauses the lanes, and reduced motion shows one still row.
 */

// Emirates' mark is a filled red badge: in the strip's single tone it reads as a blank grey square.
const BADGE_LOGOS = new Set(["EK"]);
const entries = Object.entries(airlines).filter(([code]) => !BADGE_LOGOS.has(code));
const half = Math.ceil(entries.length / 2);
const lanes = [entries.slice(0, half), entries.slice(half)];

function Logo({ code, name, hidden }: { code: string; name: string; hidden?: boolean }) {
  return (
    <li className={s.logo} aria-hidden={hidden || undefined}>
      <Image src={`/media/airlines/${code}.svg`} alt={hidden ? "" : name} title={name} width={115} height={32} unoptimized />
    </li>
  );
}

export function FlightAirlines({ online }: { online: boolean }) {
  return (
    <section className={s.section} aria-labelledby="flight-airlines-title">
      <div className={s.head}>
        <h2 id="flight-airlines-title" className={s.title}>Any airline you prefer</h2>
        <p className={s.note}>
          {online ? "The ones travellers ask for most. Not listed? Ask the desk." : "The ones travellers ask for most. Name yours when you send your route."}
        </p>
      </div>
      <div className={s.sky} tabIndex={0} aria-label="Airlines we book">
        {lanes.map((lane, i) => (
          <ul key={i} className={s.lane} data-reverse={i % 2 === 1 || undefined}>
            {lane.map(([code, name]) => <Logo key={code} code={code} name={name} />)}
            {lane.map(([code, name]) => <Logo key={`${code}-again`} code={code} name={name} hidden />)}
          </ul>
        ))}
      </div>
    </section>
  );
}
