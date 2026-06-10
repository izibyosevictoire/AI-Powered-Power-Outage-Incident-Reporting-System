import { useState } from "react";
import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { Loader2, MapPin, Navigation } from "lucide-react";
import { MapResizeHandler } from "./MapResizeHandler";
import { RwandaBoundsLock, RwandaCountryFit } from "./RwandaMapLayers";
import {
  RWANDA_BOUNDS,
  RWANDA_CENTER,
  RWANDA_MAX_ZOOM,
  RWANDA_PIN_ZOOM,
  formatCoordinates,
  isWithinRwanda,
  reverseGeocodeRwanda,
} from "../../lib/rwandaMap";

const pinIcon = L.divIcon({
  className: "",
  html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#005BAA;border:2px solid #fff;transform:rotate(-45deg);box-shadow:0 2px 8px rgba(0,0,0,.35)"></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

type LocationPinPickerProps = {
  position: [number, number] | null;
  addressLabel: string;
  onPositionChange: (position: [number, number], addressLabel: string) => void;
  onError?: (message: string) => void;
};

function MapClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

export function LocationPinPicker({ position, addressLabel, onPositionChange, onError }: LocationPinPickerProps) {
  const [locating, setLocating] = useState(false);
  const [resolving, setResolving] = useState(false);

  const applyPin = async (lat: number, lng: number) => {
    if (!isWithinRwanda(lat, lng)) {
      onError?.("That point is outside Rwanda. Please pick a location within Rwanda.");
      return;
    }
    setResolving(true);
    const label = await reverseGeocodeRwanda(lat, lng);
    onPositionChange([lat, lng], label);
    setResolving(false);
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      onError?.("Geolocation is not supported on this device.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (result) => {
        setLocating(false);
        void applyPin(result.coords.latitude, result.coords.longitude);
      },
      () => {
        setLocating(false);
        onError?.("Unable to read your location. Allow location access or tap the map to place a pin.");
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  };

  return (
    <div className="space-y-2 rounded-lg border border-gray-100 bg-[#EAF3FC]/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] font-medium text-gray-900">Pin your incident location in Rwanda</p>
        <button
          type="button"
          onClick={useCurrentLocation}
          disabled={locating || resolving}
          className="inline-flex items-center gap-1 rounded-lg bg-[#005BAA] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#003F7D] disabled:opacity-60"
        >
          {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Navigation className="h-3.5 w-3.5" />}
          Use my location
        </button>
      </div>

      <p className="text-[11px] text-gray-600">Tap the map to move the pin, or use your phone&apos;s GPS.</p>

      <div className="h-48 overflow-hidden rounded-lg border border-gray-200 sm:h-52">
        <MapContainer
          center={position ?? RWANDA_CENTER}
          zoom={position ? RWANDA_PIN_ZOOM : 9}
          className="h-full w-full"
          scrollWheelZoom
          maxBounds={RWANDA_BOUNDS}
          maxBoundsViscosity={1}
          maxZoom={RWANDA_MAX_ZOOM}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            noWrap
          />
          <MapResizeHandler />
          <RwandaBoundsLock />
          <RwandaCountryFit active={!position} />
          <MapClickHandler onPick={(lat, lng) => void applyPin(lat, lng)} />
          {position ? (
            <Marker
              position={position}
              icon={pinIcon}
              draggable
              eventHandlers={{
                dragend: (event) => {
                  const marker = event.target;
                  const { lat, lng } = marker.getLatLng();
                  void applyPin(lat, lng);
                },
              }}
            />
          ) : null}
        </MapContainer>
      </div>

      {position ? (
        <div className="flex items-start gap-2 rounded-lg border border-gray-200/60 bg-white px-2.5 py-2 text-[11px] text-gray-700">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#005BAA]" />
          <div className="min-w-0">
            <p className="font-semibold text-gray-900">{resolving ? "Updating address..." : "Pinned address"}</p>
            <p className="mt-0.5 break-words">{addressLabel || formatCoordinates(position[0], position[1])}</p>
            <p className="mt-0.5 text-gray-500">{formatCoordinates(position[0], position[1])}</p>
          </div>
        </div>
      ) : (
        <p className="text-[11px] text-amber-700">Waiting for a pin  -  allow location or tap the map.</p>
      )}
    </div>
  );
}
