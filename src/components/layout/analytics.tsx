"use client";

import * as React from "react";
import Script from "next/script";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { contactEvent, landingPage, track } from "@/lib/track";

/**
 * Google Analytics 4 and the Meta pixel, behind a consent choice.
 *
 * Nothing loads, and no banner shows, unless NEXT_PUBLIC_GA_ID or
 * NEXT_PUBLIC_META_PIXEL_ID is set. With an ID set, the visitor is asked once;
 * the answer is kept in this browser. Declining loads nothing. Dashboards and
 * sign-in pages are never measured.
 */

const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";
const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";
const KEY = "thrill:analytics-consent";
const EVENT = "thrill:analytics-consent";
const PRIVATE = /^\/(account|provider|admin|staff|sign-in|sign-up|reset-password|forgot-password|pay|checkout)/;

type Choice = "granted" | "denied" | null;

function read(): Choice {
  try {
    const value = window.localStorage.getItem(KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

function choose(choice: "granted" | "denied") {
  try {
    window.localStorage.setItem(KEY, choice);
  } catch {
    // Without storage the choice lasts this page only.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function Analytics() {
  const choice = React.useSyncExternalStore(subscribe, read, () => "denied" as Choice);
  const pathname = usePathname();

  // Every WhatsApp and phone link on the site, wherever it sits, counts as a contact.
  React.useEffect(() => {
    landingPage();
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      const name = contactEvent(link?.getAttribute("href") ?? null);
      if (name) track(name, { placement: link?.getAttribute("data-placement") ?? "link" });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  if (!GA_ID && !PIXEL_ID) return null;
  if (PRIVATE.test(pathname)) return null;

  if (choice === null) {
    return (
      <div
        role="region"
        aria-label="Cookie choice"
        className="fixed inset-x-3 bottom-24 z-[60] mx-auto max-w-xl rounded-2xl bg-forest-950 p-4 text-sm text-bone-50 shadow-[0_20px_50px_-20px_rgb(4_14_10/0.7)] ring-1 ring-white/10 sm:bottom-6 sm:p-5"
      >
        <p className="leading-relaxed">
          We use analytics cookies to see which trips and pages help travellers, and to measure our
          adverts. Nothing is set unless you agree.{" "}
          <Link href="/legal/privacy" className="font-semibold underline underline-offset-4">
            Privacy notice
          </Link>
        </p>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => choose("granted")}
            className="h-10 rounded-[2px] bg-sun-500 px-5 font-semibold text-forest-950 hover:bg-sun-300"
          >
            Accept
          </button>
          <button
            type="button"
            onClick={() => choose("denied")}
            className="h-10 rounded-[2px] px-5 font-semibold text-bone-50 ring-1 ring-white/25 hover:bg-white/10"
          >
            Decline
          </button>
        </div>
      </div>
    );
  }
  if (choice !== "granted") return null;

  return (
    <>
      {GA_ID ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config',${JSON.stringify(GA_ID)});`}
          </Script>
        </>
      ) : null}
      {PIXEL_ID ? (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',${JSON.stringify(PIXEL_ID)});fbq('track','PageView');`}
        </Script>
      ) : null}
    </>
  );
}
