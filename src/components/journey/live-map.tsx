"use client";

import * as React from "react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { LIVE_MAP, RWANDA_VIEW, type JourneyStop } from "@/lib/rwanda-journey";

/**
 * Rwanda on a real map: OpenFreeMap's street map (OpenStreetMap data, free,
 * no key) with real towns, roads, parks and lakes, draped over our own
 * terrain tiles so the volcanoes and hills stand up in 3D. The camera flies
 * to each stop of the scroll journey, tilted.
 *
 * MapLibre (open source) loads only when this mounts. The map is not
 * draggable: the page scroll drives it. `onReady` fires once the first view
 * has drawn, so the relief map beneath stays until then.
 */

let liveMapSupport: boolean | undefined;

/** Checked once per page: a WebGL context is created to test, so never on every render. */
export function canUseLiveMap() {
  if (typeof window === "undefined") return false;
  if (liveMapSupport !== undefined) return liveMapSupport;
  if (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
  ) {
    return (liveMapSupport = false);
  }
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    liveMapSupport = !!gl;
  } catch {
    liveMapSupport = false;
  }
  return liveMapSupport;
}

function pinElement(stop: JourneyStop) {
  const el = document.createElement("div");
  el.className = "journey-pin";
  el.dataset.stop = stop.id;
  el.innerHTML = `<span class="journey-pin-label"><span class="hidden lg:inline">${stop.place}</span><span class="lg:hidden">${stop.short}</span></span><span class="journey-pin-dot"></span>`;
  return el;
}

function fly(m: MapLibreMap, markers: Marker[], stops: JourneyStop[], active: number) {
  const stop = active > 0 ? stops[active - 1] : null;
  if (stop) {
    m.flyTo({ center: [stop.camera.lon, stop.camera.lat], zoom: stop.camera.zoom, pitch: 58, bearing: stop.camera.bearing, duration: 2600, essential: true });
  } else {
    m.flyTo({ center: [RWANDA_VIEW.lon, RWANDA_VIEW.lat], zoom: RWANDA_VIEW.zoom, pitch: 30, bearing: 0, duration: 2200, essential: true });
  }
  for (const marker of markers) {
    const el = marker.getElement();
    const on = !!stop && el.dataset.stop === stop.id;
    el.dataset.on = on ? "true" : "false";
    el.dataset.quiet = stop && !on ? "true" : "false";
  }
}

export function LiveMap({ stops, active, onReady }: { stops: JourneyStop[]; active: number; onReady: () => void }) {
  const box = React.useRef<HTMLDivElement>(null);
  const map = React.useRef<MapLibreMap | null>(null);
  const markers = React.useRef<Marker[]>([]);
  const readyRef = React.useRef(onReady);
  const activeRef = React.useRef(active);
  React.useEffect(() => {
    readyRef.current = onReady;
    activeRef.current = active;
  });

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const maplibre = (await import("maplibre-gl")).default;
      if (cancelled || !box.current) return;
      const origin = window.location.origin;
      const m = new maplibre.Map({
        container: box.current,
        style: LIVE_MAP.style,
        interactive: false,
        attributionControl: { compact: true, customAttribution: LIVE_MAP.attribution },
        center: [RWANDA_VIEW.lon, RWANDA_VIEW.lat],
        zoom: RWANDA_VIEW.zoom,
        pitch: 30,
        maxPitch: 75,
      });
      map.current = m;
      m.on("load", () => {
        if (cancelled) return;
        m.addSource("dem", {
          type: "raster-dem",
          tiles: [origin + LIVE_MAP.dem],
          tileSize: 256,
          minzoom: 7,
          maxzoom: 11,
          bounds: LIVE_MAP.bounds,
          encoding: "terrarium",
        });
        // Hill shading under the roads and labels, then the hills themselves.
        const firstSymbol = m.getStyle().layers.find((layer) => layer.type === "symbol")?.id;
        m.addSource("dem-shade", {
          type: "raster-dem",
          tiles: [origin + LIVE_MAP.dem],
          tileSize: 256,
          minzoom: 7,
          maxzoom: 11,
          bounds: LIVE_MAP.bounds,
          encoding: "terrarium",
        });
        m.addLayer(
          { id: "relief", type: "hillshade", source: "dem-shade", paint: { "hillshade-exaggeration": 0.45, "hillshade-shadow-color": "#3b4a3f" } },
          firstSymbol,
        );
        m.setTerrain({ source: "dem", exaggeration: 1.6 });
        m.addSource("mask", { type: "geojson", data: origin + LIVE_MAP.mask });
        m.addSource("border", { type: "geojson", data: origin + LIVE_MAP.border });
        m.addLayer({ id: "outside", type: "fill", source: "mask", paint: { "fill-color": "#f4f1ea", "fill-opacity": 0.55 } }, firstSymbol);
        m.addLayer({ id: "border", type: "line", source: "border", paint: { "line-color": "#e0a800", "line-width": 2, "line-opacity": 0.9 } });
        markers.current = stops.map((stop) =>
          new maplibre.Marker({ element: pinElement(stop), anchor: stop.labelBelow ? "top" : "bottom" })
            .setLngLat([stop.camera.lon, stop.camera.lat])
            .addTo(m),
        );
        m.once("idle", () => {
          if (cancelled) return;
          readyRef.current();
          fly(m, markers.current, stops, activeRef.current);
        });
      });
    })();
    return () => {
      cancelled = true;
      markers.current.forEach((marker) => marker.remove());
      map.current?.remove();
      map.current = null;
    };
  }, [stops]);

  React.useEffect(() => {
    if (map.current && markers.current.length) fly(map.current, markers.current, stops, active);
  }, [active, stops]);

  // MapLibre makes its container position: relative, so the container fills a positioned wrapper.
  return (
    <div className="absolute inset-0" aria-hidden>
      <div ref={box} className="h-full w-full" />
    </div>
  );
}
