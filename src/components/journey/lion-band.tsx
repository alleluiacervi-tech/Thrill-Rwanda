import Image from "next/image";
import { Button } from "@/components/ui/button";
import { licenceUrl, photoCredits } from "@/lib/photo-credits";

const PICTURE = "/media/photos/akagera-lion-standing.jpg";
const CREDIT = photoCredits.find((item) => item.src === PICTURE)!;

/**
 * One lion, given half the screen. The photograph was taken in Akagera, and
 * what it says is what the park's page says: lions were brought back and are
 * breeding. Nobody is promised a sighting.
 */
export function LionBand({ action = true }: { action?: boolean }) {
  return (
    <section aria-labelledby="lion-title" className="on-dark grid bg-forest-950 text-bone-50 lg:min-h-[min(54rem,94svh)] lg:grid-cols-2">
      <div className="photo-open relative aspect-[4/5] overflow-hidden bg-forest-900 lg:aspect-auto">
        <Image src={PICTURE} alt="A male lion walking straight toward the camera in Akagera National Park" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover object-[50%_22%]" />
      </div>
      <div className="flex flex-col justify-between gap-16 px-5 py-16 sm:px-8 sm:py-20 lg:px-16 lg:py-20 xl:px-24">
        <div className="my-auto">
          <h2 id="lion-title" className="max-w-[9ch] text-[clamp(3.5rem,1.8rem+6vw,8rem)] leading-[0.92]">King of the jungle</h2>
          <p className="mt-12 max-w-md text-[1.125rem] leading-relaxed text-forest-100">
            Lions were brought back to Akagera, and they are breeding there. Go out at first light and you may meet one on the road.
          </p>
          {action ? (
            <Button href="/national-parks/akagera" variant="accent" size="lg" className="mt-10" data-service="TRIP" data-placement="SERVICE_REQUEST">
              See Akagera
            </Button>
          ) : null}
        </div>
        <p className="text-sm text-forest-100">
          Photograph: <a href={CREDIT.page} rel="noopener" className="underline underline-offset-4">{CREDIT.by}</a>,{" "}
          <a href={licenceUrl(CREDIT)} rel="license noopener" className="underline underline-offset-4">{CREDIT.licence}</a>
        </p>
      </div>
    </section>
  );
}
