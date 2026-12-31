"use client";

import * as React from "react";
import Link from "next/link";
import { Plane } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Kigali's routes as an airline route map: Kigali at the centre, each city
 * placed by its real compass bearing (north up) and its distance (square-root
 * scale, so nearby capitals are not crushed against the centre), with rings
 * at 1,000, 3,000 and 6,000 km. Pointing at or focusing a city lights its
 * route and fills the panel beside the map; every city is a link to its
 * route page. The routes draw out from Kigali once, when the map loads.
 */

export type MapRoute = {
  code: string;
  city: string;
  country: string;
  countryName: string;
  km: number;
  /** Degrees clockwise from north, from Kigali. */
  bearing: number;
  href: string;
  /** A real recent fare, already formatted, when the fare check has one. */
  fare?: string;
};

const SIZE = 600;
const C = SIZE / 2;
const RADIUS = 262;
/** Cities whose label goes on the other side, so neighbours never collide. */
const LABEL_FLIP = new Set(["IST", "EBB"]);
const MAX_KM = 7000;
const RINGS = [1000, 3000, 6000];

const radiusFor = (km: number) => (RADIUS * Math.sqrt(Math.min(km, MAX_KM))) / Math.sqrt(MAX_KM);

function point(km: number, bearing: number) {
  const r = radiusFor(km);
  const a = (bearing * Math.PI) / 180;
  // Rounded: the server and the browser can differ in the last digit of sin/cos, which breaks hydration.
  const round = (n: number) => Math.round(n * 10) / 10;
  return { x: round(C + r * Math.sin(a)), y: round(C - r * Math.cos(a)) };
}

/** A gently bowed path from Kigali to the city, like a route line on an airline map. */
function arc(x: number, y: number) {
  const mx = (C + x) / 2;
  const my = (C + y) / 2;
  const dx = x - C;
  const dy = y - C;
  const bow = 0.18;
  return `M${C} ${C} Q${(mx - dy * bow).toFixed(1)} ${(my + dx * bow).toFixed(1)} ${x} ${y}`;
}

export function RouteMap({
  routes,
  flightAction,
  intro,
  className,
}: {
  routes: MapRoute[];
  flightAction: string;
  /** The heading and lede, set above the route panel. */
  intro?: React.ReactNode;
  className?: string;
}) {
  const [active, setActive] = React.useState(routes[0]?.code ?? "");
  const current = routes.find((r) => r.code === active) ?? routes[0];
  if (!current) return null;

  return (
    <div className={cn("grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-center lg:gap-14", className)}>
      {/* The heading, then the chosen route in words. */}
      <div className="contents lg:block">
        <div className="order-1">{intro}</div>
        <div className="order-3 mt-0 lg:mt-10">
        <div className="rounded-2xl bg-white/[0.05] p-6 ring-1 ring-white/10" aria-live="polite">
          <p className="flex items-center gap-3 text-sm text-white/60">
            {/* eslint-disable-next-line @next/next/no-img-element -- a 24px flag, already an SVG */}
            <img src={`/media/flags/${current.country.toLowerCase()}.svg`} alt="" className="size-6 rounded-full object-cover ring-1 ring-white/25" />
            Kigali to {current.countryName}
          </p>
          <p className="mt-3 font-display text-4xl leading-none text-white sm:text-5xl">{current.city}</p>
          <p className="mt-3 text-[0.9375rem] text-white/70">
            <span className="tnum">{current.km.toLocaleString("en-GB")} km</span> from Kigali, KGL to {current.code}
            {current.fare ? (
              <>
                . Recently from <span className="tnum font-semibold text-sun-300">{current.fare}</span>
              </>
            ) : null}
          </p>
          <Link
            href={current.href}
            data-service="FLIGHT"
            data-placement="HOME_FARES"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-[2px] bg-sun-500 px-5 text-sm font-semibold text-forest-950 transition-colors hover:bg-sun-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Plane className="size-4" aria-hidden />
            See fares to {current.city}
          </Link>
        </div>
        <Link
          href="/flights"
          data-service="FLIGHT"
          data-placement="HOME_FARES"
          className="mt-4 inline-block text-sm font-semibold text-white/70 underline decoration-white/30 underline-offset-4 hover:text-white"
        >
          Somewhere else? {flightAction}
        </Link>
        </div>
      </div>

      {/* The map. */}
      <div className="order-2 -mx-2 sm:mx-0">
        <svg
          viewBox={`20 20 ${SIZE - 40} ${SIZE - 40}`}
          className="route-map mx-auto block w-full max-w-[36rem] overflow-visible"
          role="group"
          aria-label="Routes from Kigali"
        >
          <defs>
            {routes.map((r) => (
              <clipPath key={r.code} id={`flag-${r.code}`}>
                <circle r="11" />
              </clipPath>
            ))}
          </defs>

          {/* Distance rings, labelled at the top. */}
          {RINGS.map((km) => (
            <g key={km} aria-hidden>
              <circle cx={C} cy={C} r={radiusFor(km)} fill="none" stroke="rgb(255 255 255 / 0.1)" strokeDasharray="2 6" />
              <text x={C + 6} y={C - radiusFor(km) - 6} fontSize="11" fill="rgb(255 255 255 / 0.38)" className="tnum">
                {km.toLocaleString("en-GB")} km
              </text>
            </g>
          ))}
          <text x={C} y={C - RADIUS - 18} textAnchor="middle" fontSize="11" fontWeight="600" fill="rgb(255 255 255 / 0.45)" aria-hidden>
            N
          </text>

          {/* Routes: drawn out from Kigali once; the chosen one in gold. */}
          {routes.map((r, i) => {
            const p = point(r.km, r.bearing);
            const on = r.code === active;
            return (
              <path
                key={r.code}
                d={arc(p.x, p.y)}
                pathLength={1}
                fill="none"
                stroke={on ? "var(--color-sun-400)" : "rgb(255 255 255 / 0.22)"}
                strokeWidth={on ? 2 : 1.2}
                strokeLinecap="round"
                className="route-line transition-[stroke] duration-300"
                style={{ animationDelay: `${0.15 + i * 0.08}s` }}
                aria-hidden
              />
            );
          })}

          {/* Kigali. */}
          <g aria-hidden>
            <circle cx={C} cy={C} r="9" fill="var(--color-sun-500)" />
            <circle cx={C} cy={C} r="16" fill="none" stroke="var(--color-sun-500)" strokeOpacity="0.4" />
            <text x={C} y={C + 34} textAnchor="middle" fontSize="15" fontWeight="600" fill="white">
              Kigali
            </text>
          </g>

          {/* Cities: each a link, placed by bearing and distance. */}
          {routes.map((r) => {
            const p = point(r.km, r.bearing);
            const right = (p.x >= C) !== LABEL_FLIP.has(r.code);
            const on = r.code === active;
            return (
              <a
                key={r.code}
                href={r.href}
                aria-label={`${r.city}, ${r.countryName}: ${r.km.toLocaleString("en-GB")} km from Kigali. See fares.`}
                onPointerEnter={() => setActive(r.code)}
                onFocus={() => setActive(r.code)}
                data-service="FLIGHT"
                data-placement="HOME_FARES"
                className="route-city outline-none"
              >
                <circle cx={p.x} cy={p.y} r="22" fill="transparent" />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="14"
                  fill="#102820"
                  stroke={on ? "var(--color-sun-400)" : "rgb(255 255 255 / 0.35)"}
                  strokeWidth={on ? 2.5 : 1.5}
                  className="transition-[stroke] duration-300"
                />
                <image
                  href={`/media/flags/${r.country.toLowerCase()}.svg`}
                  x={-11}
                  y={-11}
                  width={22}
                  height={22}
                  preserveAspectRatio="xMidYMid slice"
                  clipPath={`url(#flag-${r.code})`}
                  transform={`translate(${p.x} ${p.y})`}
                />
                <text
                  x={p.x + (right ? 22 : -22)}
                  y={p.y - 2}
                  textAnchor={right ? "start" : "end"}
                  fontSize="17"
                  fontWeight="600"
                  fill={on ? "var(--color-sun-300)" : "white"}
                  className="transition-[fill] duration-300"
                >
                  {r.city}
                </text>
                <text
                  x={p.x + (right ? 22 : -22)}
                  y={p.y + 15}
                  textAnchor={right ? "start" : "end"}
                  fontSize="13"
                  fill="rgb(255 255 255 / 0.55)"
                  className="tnum"
                >
                  {r.code}, {r.km.toLocaleString("en-GB")} km
                </text>
              </a>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
