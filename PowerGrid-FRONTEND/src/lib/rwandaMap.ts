import type { LatLngBoundsExpression } from "leaflet";

/** Tight bounding box for Rwanda  -  used to block pan/zoom outside the country. */
export const RWANDA_BOUNDS: LatLngBoundsExpression = [
  [-2.838, 28.862],
  [-1.047, 30.896],
];

export const RWANDA_CENTER: [number, number] = [-1.9403, 29.8739];

export const RWANDA_PIN_ZOOM = 14;
export const RWANDA_MAX_ZOOM = 18;

/** Fallback only; real min zoom is computed per map size in lockMapToRwandaOnly. */
export const RWANDA_MIN_ZOOM_FALLBACK = 9;

export function isWithinRwanda(lat: number, lng: number) {
  const bounds = RWANDA_BOUNDS as [[number, number], [number, number]];
  const [[south, west], [north, east]] = bounds;
  return lat >= south && lat <= north && lng >= west && lng <= east;
}

export function formatCoordinates(lat: number, lng: number) {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

/** Approximate district centers  -  matches backend RwandaGeoUtil for address-only reports. */
const DISTRICT_CENTERS: Record<string, [number, number]> = {
  bugesera: [-2.162, 30.139],
  gatsibo: [-1.672, 30.434],
  kayonza: [-1.857, 30.524],
  kirehe: [-2.165, 30.643],
  ngoma: [-2.152, 30.486],
  nyagatare: [-1.298, 30.326],
  rwamagana: [-1.949, 30.434],
  gasabo: [-1.929, 30.104],
  kicukiro: [-1.97, 30.109],
  nyarugenge: [-1.944, 30.061],
  burera: [-1.479, 29.784],
  gakenke: [-1.663, 29.758],
  gicumbi: [-1.576, 30.067],
  musanze: [-1.5, 29.634],
  rulindo: [-1.807, 29.979],
  gisagara: [-2.576, 29.911],
  huye: [-2.597, 29.739],
  kamonyi: [-2.015, 29.878],
  muhanga: [-2.084, 29.755],
  nyamagabe: [-2.351, 29.552],
  nyanza: [-2.352, 29.751],
  nyaruguru: [-2.437, 29.563],
  ruhango: [-2.255, 29.758],
  karongi: [-2.062, 29.348],
  ngororero: [-1.743, 29.544],
  nyabihu: [-1.657, 29.505],
  rubavu: [-1.693, 29.268],
  rusizi: [-2.479, 28.908],
  rutsiro: [-2.082, 29.348],
  nyamasheke: [-2.406, 29.081],
};

export const RWANDA_DISTRICTS = Object.keys(DISTRICT_CENTERS).map(
  (key) => key.charAt(0).toUpperCase() + key.slice(1),
);

export function districtMapCenter(district: string): [number, number] | null {
  const key = district.trim().toLowerCase();
  return DISTRICT_CENTERS[key] ?? null;
}

export function buildMapHref(options: { incidentId?: string; lat?: number; lng?: number }) {
  const params = new URLSearchParams();
  if (options.incidentId) params.set("incident", options.incidentId);
  if (options.lat != null && options.lng != null) {
    params.set("lat", String(options.lat));
    params.set("lng", String(options.lng));
  }
  const query = params.toString();
  return query ? `/map?${query}` : "/map";
}

export async function reverseGeocodeRwanda(lat: number, lng: number): Promise<string> {
  try {
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.searchParams.set("format", "json");
    url.searchParams.set("lat", String(lat));
    url.searchParams.set("lon", String(lng));
    url.searchParams.set("zoom", "16");
    const response = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return formatCoordinates(lat, lng);
    const payload = (await response.json()) as { display_name?: string };
    return payload.display_name?.trim() || formatCoordinates(lat, lng);
  } catch {
    return formatCoordinates(lat, lng);
  }
}
