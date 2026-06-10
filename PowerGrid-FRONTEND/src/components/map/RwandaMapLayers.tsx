import { useEffect } from "react";
import L from "leaflet";
import { useMap } from "react-leaflet";
import { RWANDA_BOUNDS, RWANDA_MIN_ZOOM_FALLBACK } from "../../lib/rwandaMap";

function rwandaLatLngBounds() {
  const [[south, west], [north, east]] = RWANDA_BOUNDS as [[number, number], [number, number]];
  return L.latLngBounds(L.latLng(south, west), L.latLng(north, east));
}

/** Max zoom-out is limited so the viewport always shows Rwanda only (no neighboring countries). */
export function lockMapToRwandaOnly(map: L.Map) {
  const bounds = rwandaLatLngBounds();
  map.setMaxBounds(bounds);
  map.options.maxBoundsViscosity = 1;

  const minZoom = map.getBoundsZoom(bounds, true);
  const safeMinZoom = Number.isFinite(minZoom) ? minZoom : RWANDA_MIN_ZOOM_FALLBACK;
  map.setMinZoom(safeMinZoom);

  if (map.getZoom() < safeMinZoom) {
    map.setZoom(safeMinZoom);
  }

  return safeMinZoom;
}

export function RwandaBoundsLock() {
  const map = useMap();

  useEffect(() => {
    const applyLock = () => lockMapToRwandaOnly(map);

    map.whenReady(applyLock);
    map.on("resize", applyLock);

    return () => {
      map.off("resize", applyLock);
    };
  }, [map]);

  return null;
}

type RwandaCountryFitProps = {
  active: boolean;
};

/** Fits the whole country in view  -  used when the map first loads without a pin focus. */
export function RwandaCountryFit({ active }: RwandaCountryFitProps) {
  const map = useMap();

  useEffect(() => {
    if (!active) return;

    const fit = () => {
      const bounds = rwandaLatLngBounds();
      lockMapToRwandaOnly(map);
      map.fitBounds(bounds, { padding: [12, 12], animate: false });
    };

    map.whenReady(fit);
    map.on("resize", fit);

    return () => {
      map.off("resize", fit);
    };
  }, [active, map]);

  return null;
}

type MapFocusProps = {
  center: [number, number];
  zoom: number;
};

export function MapFocus({ center, zoom }: MapFocusProps) {
  const map = useMap();

  useEffect(() => {
    const minZoom = map.getMinZoom();
    const targetZoom = Math.max(zoom, minZoom);
    map.flyTo(center, targetZoom, { duration: 0.8 });
  }, [center, map, zoom]);

  return null;
}
