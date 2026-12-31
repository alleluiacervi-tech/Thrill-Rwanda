import Image from "next/image";
import type { Park } from "@/lib/national-parks";
import { RELIEF_MAP } from "@/lib/rwanda-journey";
import { cn } from "@/lib/utils";

/** Where a park sits in Rwanda: our relief map with its pin. Stands in for a photograph we do not have. */
export function ParkMap({ park, className }: { park: Park; className?: string }) {
  return (
    <div role="img" aria-label={`Map of Rwanda showing where ${park.name} is`} className={cn("relative grid place-items-center overflow-hidden bg-bone-200 p-6 sm:p-10", className)}>
      <div className="relative aspect-[1602/1414] w-full max-w-[34rem]">
        <Image src={RELIEF_MAP.src} alt="" fill sizes="(min-width: 1024px) 40vw, 90vw" className="object-contain" />
        {park.pins.map((pin) => (
          <span
            key={`${pin.x}-${pin.y}`}
            className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sun-400 shadow-[0_0_0_3px_white,0_4px_12px_rgb(4_14_10/0.5)]"
            style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
          />
        ))}
      </div>
    </div>
  );
}
