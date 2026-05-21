import rwandaLocationsJson from "../data/rwandaLocations.json";

type RwandaLocations = Record<string, Record<string, Record<string, Record<string, string[]>>>>;

const RWANDA_LOCATIONS = rwandaLocationsJson as RwandaLocations;

function sortedKeys<T extends string>(values: T[]) {
  return [...values].sort((a, b) => a.localeCompare(b));
}

export function getProvinces() {
  return sortedKeys(Object.keys(RWANDA_LOCATIONS));
}

export function getDistricts(province: string) {
  const districts = RWANDA_LOCATIONS[province];
  if (!districts) return [];
  return sortedKeys(Object.keys(districts));
}

export function getSectors(province: string, district: string) {
  const sectors = RWANDA_LOCATIONS[province]?.[district];
  if (!sectors) return [];
  return sortedKeys(Object.keys(sectors));
}

export function getCells(province: string, district: string, sector: string) {
  const cells = RWANDA_LOCATIONS[province]?.[district]?.[sector];
  if (!cells) return [];
  return sortedKeys(Object.keys(cells));
}

export function getVillages(province: string, district: string, sector: string, cell: string) {
  const villages = RWANDA_LOCATIONS[province]?.[district]?.[sector]?.[cell];
  if (!villages) return [];
  return sortedKeys(villages);
}

export function buildRwandaLocationLabel(parts: {
  province: string;
  district: string;
  sector: string;
  cell: string;
  village: string;
  streetAddress?: string;
}) {
  const hierarchy = [parts.village, parts.cell, parts.sector, parts.district, parts.province].filter(Boolean).join(", ");
  if (!parts.streetAddress?.trim()) return hierarchy;
  return `${parts.streetAddress.trim()}, ${hierarchy}`;
}
