import { useCallback, useEffect, useState } from "react";
import {
  CircleMarker,
  MapContainer,
  Polygon,
  Polyline,
  Popup,
  TileLayer,
  useMapEvents,
} from "react-leaflet";
import type { LatLngTuple } from "leaflet";
import { apiBaseUrl, responseError } from "./api";
import { CheckIcon, MapPinIcon, RefreshIcon, UndoIcon } from "./components/Icons";
import { AlertBanner, EmptyState } from "./components/UI";
import type { Boundary, MapProperty, Role } from "./types";

const defaultCenter: LatLngTuple = [20.5937, 78.9629];

function MapClickHandler({
  enabled,
  onPoint,
}: {
  enabled: boolean;
  onPoint: (point: number[]) => void;
}) {
  useMapEvents({
    click(event) {
      if (enabled) onPoint([event.latlng.lng, event.latlng.lat]);
    },
  });
  return null;
}

function positionsFor(boundary: Boundary): LatLngTuple[][] {
  return boundary.coordinates.map((ring) =>
    ring.map(([longitude, latitude]) => [latitude, longitude] as LatLngTuple),
  );
}

export function PropertyMap({ token, role }: { token: string; role: Role }) {
  const [properties, setProperties] = useState<MapProperty[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [draftPoints, setDraftPoints] = useState<number[][]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [refreshTick, setRefreshTick] = useState(0);
  const load = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    let active = true;
    void fetch(`${apiBaseUrl}/gis/properties`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(await responseError(response, "Unable to load property map."));
        }
        return (await response.json()) as MapProperty[];
      })
      .then((data) => {
        if (!active) return;
        setProperties(data);
        const selectable =
          role === "citizen"
            ? data.filter((property) => property.application_status === "draft")
            : data;
        setSelectedId((current) =>
          current && selectable.some((property) => property.id === current)
            ? current
            : selectable[0]?.id ?? "",
        );
        setError("");
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Unable to load property map.");
      });
    return () => {
      active = false;
    };
  }, [role, token, refreshTick]);

  useEffect(() => {
    const refresh = () => {
      load();
    };
    window.addEventListener("land-registry-properties-updated", refresh);
    return () => window.removeEventListener("land-registry-properties-updated", refresh);
  }, [load]);

  const center = properties.find((property) => property.boundary)?.boundary?.coordinates[0][0];
  const mapCenter: LatLngTuple = center ? [center[1], center[0]] : defaultCenter;
  const draftProperties = properties.filter((property) => property.application_status === "draft");
  const canEdit =
    role === "citizen" && draftProperties.some((property) => property.id === selectedId);

  async function saveBoundary() {
    if (draftPoints.length < 3) {
      setError("Add at least three boundary points before saving.");
      return;
    }
    const closedRing = [...draftPoints, draftPoints[0]];
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`${apiBaseUrl}/gis/properties/${selectedId}/boundary`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ type: "Polygon", coordinates: [closedRing] }),
      });
      if (!response.ok) {
        throw new Error(await responseError(response, "Unable to save property boundary."));
      }
      setDraftPoints([]);
      setMessage("Property boundary saved. Other parcels are checked for area overlap.");
      load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save property boundary.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-8 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-700/15">
              <MapPinIcon size={16} />
            </span>
            <h2 className="text-xl font-bold text-slate-900">
              {role === "government" ? "Property inventory map" : "My property map"}
            </h2>
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            {role === "government"
              ? `${properties.length} property record(s) across the registry; click a parcel to inspect details.`
              : "Select a draft property, click points around its boundary on the map, and save. Boundaries are optional."}
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
        >
          <RefreshIcon size={14} />
          <span>Refresh map</span>
        </button>
      </div>

      {role === "citizen" && (
        <div className="mt-5 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4">
          <label className="min-w-60 flex-1 text-xs font-bold uppercase tracking-wider text-slate-600">
            Draft property to trace
            <select
              value={selectedId}
              disabled={draftProperties.length === 0}
              onChange={(event) => {
                setSelectedId(event.target.value);
                setDraftPoints([]);
                setError("");
              }}
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none disabled:opacity-60"
            >
              {draftProperties.map((property) => (
                <option key={property.id} value={property.id}>
                  {property.title}
                </option>
              ))}
              {draftProperties.length === 0 && <option value="">No draft properties</option>}
            </select>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <span className="tabular-nums rounded-xl bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
              {draftPoints.length} point(s)
            </span>
            <button
              type="button"
              disabled={draftPoints.length === 0}
              onClick={() => {
                setDraftPoints((prev) => prev.slice(0, -1));
                setError("");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <UndoIcon size={13} />
              <span>Undo</span>
            </button>
            <button
              type="button"
              disabled={draftPoints.length === 0}
              onClick={() => {
                setDraftPoints([]);
                setError("");
              }}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={!canEdit || saving}
              onClick={() => void saveBoundary()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-900 disabled:opacity-50"
            >
              <CheckIcon size={14} />
              <span>{saving ? "Saving..." : "Save boundary"}</span>
            </button>
          </div>
        </div>
      )}

      {message && (
        <div className="mt-4">
          <AlertBanner tone="success">{message}</AlertBanner>
        </div>
      )}
      {error && (
        <div className="mt-4">
          <AlertBanner tone="error">{error}</AlertBanner>
        </div>
      )}

      {properties.length === 0 && !error ? (
        <div className="mt-5">
          <EmptyState
            icon={<MapPinIcon size={22} />}
            title="No mapped parcels yet"
            description="Create a property first to begin plotting parcel boundaries on the GIS map."
          />
        </div>
      ) : (
        <>
          <div className="mt-5 h-[29rem] overflow-hidden rounded-2xl border border-slate-200 shadow-inner">
            <MapContainer
              key={`${mapCenter[0]}-${mapCenter[1]}`}
              center={mapCenter}
              zoom={center ? 15 : 5}
              scrollWheelZoom
              className="h-full w-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapClickHandler
                enabled={canEdit}
                onPoint={(point) => setDraftPoints((current) => [...current, point])}
              />
              {properties
                .filter((property) => property.boundary)
                .map((property) => (
                  <Polygon
                    key={property.id}
                    positions={positionsFor(property.boundary!)}
                    pathOptions={{
                      color:
                        property.application_status === "approved" ? "#047857" : "#2563eb",
                      weight: 2.5,
                      fillOpacity: 0.22,
                    }}
                  >
                    <Popup>
                      <strong className="text-slate-900">{property.title}</strong>
                      <br />
                      <span className="text-slate-600">
                        {property.property_type} · {property.area_sq_meters} m²
                      </span>
                      <br />
                      <span>Status: {property.application_status}</span>
                      {role === "government" && property.owner_name ? (
                        <>
                          <br />
                          <span>Owner: {property.owner_name}</span>
                        </>
                      ) : null}
                      <br />
                      <span className="text-slate-500">{property.address}</span>
                    </Popup>
                  </Polygon>
                ))}
              {draftPoints.length > 0 && (
                <>
                  <Polyline
                    positions={draftPoints.map(
                      ([longitude, latitude]) => [latitude, longitude] as LatLngTuple,
                    )}
                    pathOptions={{ color: "#b45309", weight: 2.5, dashArray: "6 4" }}
                  />
                  {draftPoints.map(([longitude, latitude], index) => (
                    <CircleMarker
                      key={`${longitude}-${latitude}-${index}`}
                      center={[latitude, longitude]}
                      radius={5}
                      pathOptions={{ color: "#b45309", fillOpacity: 0.9 }}
                    />
                  ))}
                </>
              )}
            </MapContainer>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-700" /> Approved parcel
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-600" /> Draft / submitted parcel
              </span>
              {role === "citizen" && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-700" /> Tracing points
                </span>
              )}
            </div>
            {role === "citizen" && (
              <p>
                Click 3+ points around the parcel. Overlaps &gt; 0.01 m² in local UTM are
                rejected; shared edges are allowed.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
