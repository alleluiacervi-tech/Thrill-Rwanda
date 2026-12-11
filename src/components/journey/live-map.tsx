"use client";

import * as React from "react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { journeyThread, LIVE_MAP, RWANDA_VIEW, type JourneyStop } from "@/lib/rwanda-journey";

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

function pinElement(stop: JourneyStop, stops: JourneyStop[], onSelect: (step: number) => void) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "journey-pin";
  el.dataset.stop = stop.id;
  if (stop.labelBelow) el.dataset.below = "true";
  el.tabIndex = -1;
  el.setAttribute("aria-label", stop.place);
  el.innerHTML = `<span class="journey-pin-dot"></span><span class="journey-pin-label">${stop.short}</span>`;
  el.addEventListener("click", () => onSelect(stops.findIndex((s) => s.id === stop.id) + 1));
  return el;
}

function paintTrail(m: MapLibreMap, stops: JourneyStop[], traveled: number) {
  const gold = m.getSource("thread-gold") as { setData: (data: { type: "Feature"; properties: Record<string, never>; geometry: { type: "LineString"; coordinates: number[][] } }) => void } | undefined;
  if (!gold) return;
  const pts = stops.slice(0, traveled);
  const coordinates = pts.length >= 2 ? pts.map((s) => [s.camera.lon, s.camera.lat]) : [[stops[0]?.camera.lon ?? 0, stops[0]?.camera.lat ?? 0], [stops[0]?.camera.lon ?? 0, stops[0]?.camera.lat ?? 0]];
  gold.setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates } });
  m.setPaintProperty("thread-gold", "line-opacity", pts.length >= 2 ? 0.95 : 0);
}

function fly(m: MapLibreMap, markers: Marker[], stops: JourneyStop[], active: number, traveled: number) {
  const stop = active > 0 ? stops[active - 1] : null;
  if (stop) {
    m.flyTo({ center: [stop.camera.lon, stop.camera.lat], zoom: stop.camera.zoom, pitch: 52, bearing: stop.camera.bearing, duration: 1200, essential: true });
  } else {
    m.flyTo({ center: [RWANDA_VIEW.lon, RWANDA_VIEW.lat], zoom: RWANDA_VIEW.zoom, pitch: 30, bearing: 0, duration: 1000, essential: true });
  }
  paintTrail(m, stops, traveled);
  for (const marker of markers) {
    const el = marker.getElement();
    const on = !!stop && el.dataset.stop === stop.id;
    el.dataset.on = on ? "true" : "false";
    el.dataset.quiet = stop && !on ? "true" : "false";
    el.setAttribute("aria-pressed", on ? "true" : "false");
  }
}

export function LiveMap({
  stops,
  active,
  traveled,
  onReady,
  onSelect,
}: {
  stops: JourneyStop[];
  active: number;
  /** How many places the gold trail has reached, from the start of the thread. */
  traveled: number;
  onReady: () => void;
  onSelect: (step: number) => void;
}) {
  const box = React.useRef<HTMLDivElement>(null);
  const map = React.useRef<MapLibreMap | null>(null);
  const markers = React.useRef<Marker[]>([]);
  const readyRef = React.useRef(onReady);
  const activeRef = React.useRef(active);
  const traveledRef = React.useRef(traveled);
  const selectRef = React.useRef(onSelect);
  React.useEffect(() => {
    readyRef.current = onReady;
    activeRef.current = active;
    traveledRef.current = traveled;
    selectRef.current = onSelect;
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
        const thread = journeyThread(stops);
        m.addSource("thread", {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: { type: "LineString", coordinates: thread.map((s) => [s.camera.lon, s.camera.lat]) },
          },
        });
        const threadPaint = { "line-cap": "round" as const, "line-join": "round" as const };
        const originPoint: [number, number] = [thread[0]?.camera.lon ?? RWANDA_VIEW.lon, thread[0]?.camera.lat ?? RWANDA_VIEW.lat];
        m.addSource("thread-gold", {
          type: "geojson",
          data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [originPoint, originPoint] } },
        });
        m.addLayer(
          { id: "thread-case", type: "line", source: "thread", layout: threadPaint, paint: { "line-color": "#0f3a2c", "line-width": 5, "line-opacity": 0.28 } },
          firstSymbol,
        );
        m.addLayer(
          { id: "thread-gold", type: "line", source: "thread-gold", layout: threadPaint, paint: { "line-color": "#f8c300", "line-width": 2.5, "line-opacity": 0 } },
          firstSymbol,
        );
        markers.current = stops.map((stop) =>
          new maplibre.Marker({ element: pinElement(stop, stops, (step) => selectRef.current(step)), anchor: "center" })
            .setLngLat([stop.camera.lon, stop.camera.lat])
            .addTo(m),
        );
        m.once("idle", () => {
          if (cancelled) return;
          readyRef.current();
          fly(m, markers.current, stops, activeRef.current, traveledRef.current);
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
    if (map.current && markers.current.length) fly(map.current, markers.current, stops, active, traveled);
  }, [active, traveled, stops]);

  // MapLibre makes its container position: relative, so the container fills a positioned wrapper.
  return (
    <div className="absolute inset-0" aria-hidden>
      <div ref={box} className="h-full w-full" />
    </div>
  );
}
