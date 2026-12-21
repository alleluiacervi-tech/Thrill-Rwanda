import { cn } from "@/lib/utils";

/**
 * "We accept": the four ways to pay as small, even tiles, MTN on its own
 * yellow. Drawn inline (no image files), each in its brand's colours.
 * UrubutoPay is named in the line under the tiles rather than as a fifth
 * logo: it is how the money moves, not a way to pay.
 */

const FONT = "Arial, Helvetica, sans-serif";

function Mtn() {
  return (
    <svg viewBox="0 0 44 26" role="img" aria-label="MTN Mobile Money" className="h-[1.375rem] w-auto">
      <ellipse cx="22" cy="13" rx="20.5" ry="11.5" fill="none" stroke="#1D1D1B" strokeWidth="2" />
      <text x="22" y="17.2" textAnchor="middle" fontFamily={FONT} fontSize="11.5" fontWeight="900" fill="#1D1D1B" letterSpacing="0.3">
        MTN
      </text>
    </svg>
  );
}

function Airtel() {
  return (
    <svg viewBox="0 0 50 26" role="img" aria-label="Airtel Money" className="h-7 w-auto">
      <text x="25" y="15" textAnchor="middle" fontFamily={FONT} fontSize="16.5" fontWeight="700" fill="#E40000" letterSpacing="-0.2">
        airtel
      </text>
      <text x="25" y="24" textAnchor="middle" fontFamily={FONT} fontSize="7" fontWeight="700" fill="#E40000" letterSpacing="0.6">
        money
      </text>
    </svg>
  );
}

function Visa() {
  return (
    <svg viewBox="0 0 56 20" role="img" aria-label="Visa" className="h-[1.125rem] w-auto">
      <text x="28" y="17" textAnchor="middle" fontFamily={FONT} fontSize="19" fontWeight="900" fontStyle="italic" fill="#1434CB" letterSpacing="-0.4">
        VISA
      </text>
    </svg>
  );
}

function Mastercard() {
  return (
    <svg viewBox="0 0 40 24" role="img" aria-label="Mastercard" className="h-7 w-auto">
      <circle cx="14" cy="12" r="10" fill="#EB001B" />
      <circle cx="26" cy="12" r="10" fill="#F79E1B" />
      <path d="M20 4a10 10 0 0 1 0 16a10 10 0 0 1 0-16z" fill="#FF5F00" />
    </svg>
  );
}

const TILES = [
  { key: "mtn", Mark: Mtn, className: "bg-[#FFCB05] border-[#FFCB05]" },
  { key: "airtel", Mark: Airtel, className: "bg-white" },
  { key: "visa", Mark: Visa, className: "bg-white" },
  { key: "mastercard", Mark: Mastercard, className: "bg-white" },
] as const;

export function AcceptedPayments({ className }: { className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-2.5", className)} aria-label="Accepted payment methods">
      {TILES.map(({ key, Mark, className: tile }) => (
        <li key={key} className={cn("grid h-12 w-[5.25rem] place-items-center rounded-lg border border-bone-300", tile)}>
          <Mark />
        </li>
      ))}
    </ul>
  );
}
