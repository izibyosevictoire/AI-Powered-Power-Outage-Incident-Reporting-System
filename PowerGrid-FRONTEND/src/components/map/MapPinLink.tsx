import type { ReactNode } from "react";
import { Link } from "react-router";
import { MapPin } from "lucide-react";
import { buildMapHref } from "../../lib/rwandaMap";

type MapPinLinkProps = {
  incidentId?: string;
  latitude?: number | null;
  longitude?: number | null;
  className?: string;
  children?: ReactNode;
};

export function MapPinLink({ incidentId, latitude, longitude, className, children }: MapPinLinkProps) {
  const hasCoords = latitude != null && longitude != null && !Number.isNaN(latitude) && !Number.isNaN(longitude);
  const href = buildMapHref({
    incidentId,
    lat: hasCoords ? latitude : undefined,
    lng: hasCoords ? longitude : undefined,
  });

  return (
    <Link
      to={href}
      className={
        className ??
        "inline-flex items-center gap-1 text-[12px] font-semibold text-[#005BAA] hover:text-[#003F7D] hover:underline"
      }
    >
      <MapPin className="h-3.5 w-3.5 shrink-0" />
      {children ?? "View pin on outage map"}
    </Link>
  );
}
