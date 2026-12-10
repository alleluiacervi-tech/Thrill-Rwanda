"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

/**
 * The sign-in photograph only exists from the `lg` breakpoint up — the panel
 * is `display: none` on a phone. Putting the image in the server HTML still
 * downloads it there, and a hidden image is reported as broken. Mount it
 * after hydration, and only while the panel is actually on screen.
 */
export function AuthPanelPhoto() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const apply = () => setShow(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
  if (!show) return null;
  return (
    <Image
      src="/media/photos/volcanoes-summit-mist.jpeg"
      alt=""
      fill
      sizes="45vw"
      className="object-cover"
    />
  );
}
