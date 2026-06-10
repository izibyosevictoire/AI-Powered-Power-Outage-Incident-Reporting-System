import { useEffect, useMemo, useState } from "react";

import { Link, useSearchParams } from "react-router";

import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";

import { ListPagination } from "../components/common/ListPagination";

import { usePagination } from "../hooks/usePagination";

import { MapResizeHandler } from "../components/map/MapResizeHandler";
import { MapFocus, RwandaBoundsLock, RwandaCountryFit } from "../components/map/RwandaMapLayers";
import { useAuth } from "../hooks/useAuth";
import { isAssignedToTeam } from "../lib/dashboardRoleConfig";
import { listIncidentsApi } from "../lib/incidentApi";
import { getMyTeamsApi } from "../lib/operationsApi";

import { RWANDA_BOUNDS, RWANDA_CENTER, RWANDA_MAX_ZOOM, RWANDA_PIN_ZOOM } from "../lib/rwandaMap";

import { getOutagePointsApi } from "../lib/operationsApi";



type OutageRow = {

  id: string;

  area: string;

  fullLocation?: string;

  district?: string;

  severity: string;

  customers: number;

  position: [number, number];

  hasGpsPin?: boolean;

};



function severityColor(severity: string) {

  if (severity === "critical") return "#ef4444";

  if (severity === "high") return "#f97316";

  return "#f59e0b";

}



export function OutageMapPage() {
  const { user } = useAuth();

  const [searchParams] = useSearchParams();

  const [outages, setOutages] = useState<OutageRow[]>([]);

  const [selected, setSelected] = useState("");

  const [error, setError] = useState("");



  const focusIncidentId = searchParams.get("incident") ?? "";

  const focusLat = searchParams.get("lat");

  const focusLng = searchParams.get("lng");



  useEffect(() => {

    if (focusIncidentId) setSelected(focusIncidentId);

  }, [focusIncidentId]);



  useEffect(() => {

    let mounted = true;

    (async () => {

      try {

        const rows = await getOutagePointsApi();
        let visibleRows = rows;
        if (user?.role === "technician") {
          const teamNames = await getMyTeamsApi();
          const incidents = await listIncidentsApi();
          const allowedIds = new Set(
            incidents.filter((incident) => isAssignedToTeam(incident, teamNames)).map((incident) => incident.referenceNumber),
          );
          visibleRows = rows.filter((row) => allowedIds.has(row.id));
        }

        if (!mounted) return;

        setOutages(visibleRows);

        if (focusIncidentId && visibleRows.some((row) => row.id === focusIncidentId)) {

          setSelected(focusIncidentId);

        } else if (!focusIncidentId && visibleRows[0]) {

          setSelected(visibleRows[0].id);

        }

      } catch (loadError) {

        if (mounted) setError(loadError instanceof Error ? loadError.message : "Unable to load outage map data.");

      }

    })();

    return () => {

      mounted = false;

    };

  }, [focusIncidentId, user]);



  const mapFocus = useMemo((): { center: [number, number]; zoom: number } | null => {

    if (focusLat && focusLng) {

      const lat = Number(focusLat);

      const lng = Number(focusLng);

      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {

        return { center: [lat, lng], zoom: RWANDA_PIN_ZOOM };

      }

    }

    const match = outages.find((item) => item.id === focusIncidentId);

    if (match) return { center: match.position, zoom: RWANDA_PIN_ZOOM };

    return null;

  }, [focusIncidentId, focusLat, focusLng, outages]);



  const focusInOutageList = Boolean(focusIncidentId && outages.some((item) => item.id === focusIncidentId));

  const selectedOutage = outages.find((item) => item.id === selected) ?? outages[0];

  const outagesPagination = usePagination(outages, 5);

  const mapCenter = mapFocus?.center ?? selectedOutage?.position ?? RWANDA_CENTER;

  const mapZoom = mapFocus?.zoom ?? (mapFocus ? RWANDA_PIN_ZOOM : 9);



  return (

    <div className="w-full min-w-0 max-w-full space-y-4">

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">

        <div>

          <h1 className="text-xl font-bold text-gray-900">Outage Map</h1>

          <p className="text-xs text-[#005BAA]">Rwanda only  -  pins show GPS and address-reported incidents.</p>

        </div>

      </div>



      {error ? <p className="text-xs font-medium text-red-600">{error}</p> : null}



      <div className="flex w-full min-w-0 flex-col gap-4 lg:flex-row lg:items-stretch">

        <section className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-gray-100 bg-white shadow-sm">

          <div className="relative h-[480px] w-full lg:h-[560px]">

            <MapContainer
              className="z-0 h-full w-full"

              center={mapCenter}

              zoom={mapZoom}

              style={{ height: "100%", width: "100%" }}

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
              <RwandaCountryFit active={!mapFocus} />

              {mapFocus ? <MapFocus center={mapFocus.center} zoom={mapFocus.zoom} /> : null}



              {outages.map((item) => (

                <CircleMarker

                  key={item.id}

                  center={item.position}

                  radius={selected === item.id ? 11 : 8}

                  pathOptions={{

                    color: "#ffffff",

                    weight: 2,

                    fillColor: severityColor(item.severity),

                    fillOpacity: 0.95,

                  }}

                  eventHandlers={{ click: () => setSelected(item.id) }}

                >

                  <Popup>

                    <div className="space-y-0.5 text-xs">

                      <p className="font-semibold text-gray-900">{item.id}</p>

                      <p className="text-gray-800">{item.area}</p>

                      {item.fullLocation ? <p className="text-gray-600">{item.fullLocation}</p> : null}

                      <p className="text-gray-600">

                        {item.hasGpsPin ? "GPS pin" : "Address"} | {item.severity}

                      </p>

                      <Link to={`/incidents/${item.referenceNumber}`} className="font-semibold text-[#005BAA] hover:underline">

                        Open incident

                      </Link>

                    </div>

                  </Popup>

                </CircleMarker>

              ))}



              {mapFocus && !focusInOutageList ? (

                <CircleMarker

                  center={mapFocus.center}

                  radius={12}

                  pathOptions={{

                    color: "#ffffff",

                    weight: 3,

                    fillColor: "#005BAA",

                    fillOpacity: 1,

                  }}

                >

                  <Popup>

                    <div className="text-xs">

                      <p className="font-semibold text-gray-900">{focusIncidentId || "Incident pin"}</p>

                      <p className="text-gray-600">Focused location (may be resolved or not in active list)</p>

                    </div>

                  </Popup>

                </CircleMarker>

              ) : null}

            </MapContainer>

          </div>

        </section>



        <section className="flex min-h-0 w-full min-w-0 flex-col overflow-hidden rounded-lg border border-gray-100 bg-white shadow-sm lg:w-80 lg:shrink-0 lg:self-stretch lg:max-h-[560px]">

          <header className="shrink-0 border-b border-gray-100 px-3 py-2.5">

            <h2 className="text-sm font-semibold text-gray-900">Active Outages</h2>

            <p className="text-[11px] text-[#005BAA]">{outages.length} on map</p>

          </header>

          <div className="min-h-0 flex-1 overflow-y-auto p-3">

            {outages.length === 0 ? (

              <p className="text-xs text-gray-600">No active mapped incidents yet.</p>

            ) : (

              <div className="space-y-2">

                {outagesPagination.paginatedItems.map((item) => (

                  <button

                    key={item.id}

                    type="button"

                    onClick={() => setSelected(item.id)}

                    className={`w-full rounded-lg border p-2.5 text-left transition-colors ${

                      selected === item.id ? "border-gray-300 bg-[#EAF3FC]" : "border-gray-200 bg-white hover:border-gray-300"

                    }`}

                  >

                    <div className="flex items-center justify-between gap-2">

                      <p className="text-xs font-semibold text-gray-900">{item.id}</p>

                      <span

                        className="rounded-full px-1.5 py-0.5 text-[10px] font-medium text-white"

                        style={{ backgroundColor: severityColor(item.severity) }}

                      >

                        {item.severity}

                      </span>

                    </div>

                    <p className="mt-0.5 text-xs font-medium text-[#005BAA]">{item.area}</p>

                    {item.fullLocation ? <p className="mt-0.5 text-[11px] leading-snug text-gray-500">{item.fullLocation}</p> : null}

                    <p className="mt-0.5 text-[11px] text-gray-600">

                      {item.customers} customers | {item.hasGpsPin ? "GPS pin" : "Address"}

                    </p>

                  </button>

                ))}

              </div>

            )}

          </div>

          {outages.length > 0 ? (
            <footer className="shrink-0 border-t border-gray-100 bg-[#FFFFFF] px-3 py-2.5">
              <ListPagination
                compact
                page={outagesPagination.page}
                totalPages={outagesPagination.totalPages}
                totalItems={outagesPagination.totalItems}
                pageSize={outagesPagination.pageSize}
                onPageChange={outagesPagination.setPage}
              />
            </footer>
          ) : null}

        </section>

      </div>

    </div>

  );

}

