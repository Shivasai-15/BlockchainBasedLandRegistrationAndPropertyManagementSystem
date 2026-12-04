import { useCallback, useEffect, useState } from "react";
import { CircleMarker, MapContainer, Polygon, Polyline, Popup, TileLayer, useMapEvents } from "react-leaflet";
import type { LatLngTuple } from "leaflet";
import { responseError } from "./api";

type Role = "citizen" | "government";
type Boundary = { type: "Polygon"; coordinates: number[][][] };
type MapProperty = {
  id: string;
  title: string;
  property_type: string;
  address: string;
  area_sq_meters: number;
  application_status: string;
  boundary: Boundary | null;
  owner_name: string | null;
};

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api/v1";
const defaultCenter: LatLngTuple = [20.5937, 78.9629];

function MapClickHandler({ enabled, onPoint }: { enabled: boolean; onPoint: (point: number[]) => void }) {
  useMapEvents({
    click(event) {
      if (enabled) onPoint([event.latlng.lng, event.latlng.lat]);
    },
  });
  return null;
}

function positionsFor(boundary: Boundary): LatLngTuple[][] {
  return boundary.coordinates.map((ring) =>
    ring.map(([longitude, latitude]) => [latitude, longitude] as LatLngTuple));
}

export function PropertyMap({ token, role }: { token: string; role: Role }) {
  const [properties, setProperties] = useState<MapProperty[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [draftPoints, setDraftPoints] = useState<number[][]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch(`${apiBaseUrl}/gis/properties`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(await responseError(response, "Unable to load property map."));
      const data = await response.json() as MapProperty[];
      setProperties(data);
      const selectable = role === "citizen"
        ? data.filter((property) => property.application_status === "draft")
        : data;
      setSelectedId((current) => current && selectable.some((property) => property.id === current)
        ? current
        : selectable[0]?.id ?? "");
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load property map.");
    }
  }, [role, token]);

  // State is updated only after the request resolves.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const refresh = () => { void load(); };
    window.addEventListener("land-registry-properties-updated", refresh);
    return () => window.removeEventListener("land-registry-properties-updated", refresh);
  }, [load]);

  const center = properties.find((property) => property.boundary)?.boundary?.coordinates[0][0];
  const mapCenter: LatLngTuple = center ? [center[1], center[0]] : defaultCenter;
  const canEdit = role === "citizen"
    && properties.some((property) => property.id === selectedId && property.application_status === "draft");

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
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ type: "Polygon", coordinates: [closedRing] }),
      });
      if (!response.ok) throw new Error(await responseError(response, "Unable to save property boundary."));
      setDraftPoints([]);
      setMessage("Property boundary saved. Other parcels are checked for area overlap.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save property boundary.");
    } finally {
      setSaving(false);
    }
  }

  return <section className="mt-10 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{role === "government" ? "Property inventory map" : "My property map"}</h2>
        <p className="mt-1 text-sm text-slate-600">
          {role === "government"
            ? `${properties.length} property record(s); select a parcel for its basic details.`
            : "Select a draft property, then click the map to add boundary points. A boundary is optional."}
        </p>
      </div>
      <button type="button" onClick={() => void load()} className="text-sm font-semibold text-emerald-800 underline">Refresh map</button>
    </div>

    {role === "citizen" && <div className="mt-4 flex flex-wrap items-end gap-3">
      <label className="min-w-60 text-sm font-semibold">Draft property
        <select value={selectedId} onChange={(event) => { setSelectedId(event.target.value); setDraftPoints([]); setError(""); }} className="mt-1 block w-full rounded-lg border border-slate-300 p-2.5">
          {properties.filter((property) => property.application_status === "draft").map((property) =>
            <option key={property.id} value={property.id}>{property.title}</option>)}
        </select>
      </label>
      <button type="button" disabled={!canEdit || saving} onClick={() => void saveBoundary()} className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
        {saving ? "Saving..." : "Save boundary"}
      </button>
      <button type="button" disabled={draftPoints.length === 0} onClick={() => { setDraftPoints([]); setError(""); }} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold disabled:opacity-50">Clear points</button>
    </div>}

    {message && <p role="status" className="mt-3 text-sm text-emerald-800">{message}</p>}
    {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {properties.length === 0 && !error && <p className="mt-4 text-sm text-slate-600">Create a property to start using the map.</p>}
    {properties.length > 0 && <div className="mt-4 h-[28rem] overflow-hidden rounded-xl border border-slate-200">
      <MapContainer key={`${mapCenter[0]}-${mapCenter[1]}`} center={mapCenter} zoom={center ? 15 : 5} scrollWheelZoom className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler enabled={canEdit} onPoint={(point) => setDraftPoints((current) => [...current, point])} />
        {properties.filter((property) => property.boundary).map((property) =>
          <Polygon
            key={property.id}
            positions={positionsFor(property.boundary!)}
            pathOptions={{ color: property.application_status === "approved" ? "#047857" : "#2563eb" }}
          >
            <Popup>
              <strong>{property.title}</strong><br />
              {property.property_type} · {property.area_sq_meters} m²<br />
              Status: {property.application_status}<br />
              {role === "government" && property.owner_name ? `Owner: ${property.owner_name}` : ""}
              <br />{property.address}
            </Popup>
          </Polygon>)}
        {draftPoints.length > 0 && <>
          <Polyline positions={draftPoints.map(([longitude, latitude]) => [latitude, longitude] as LatLngTuple)} pathOptions={{ color: "#b45309" }} />
          {draftPoints.map(([longitude, latitude], index) =>
            <CircleMarker key={`${longitude}-${latitude}-${index}`} center={[latitude, longitude]} radius={5} pathOptions={{ color: "#b45309" }} />)}
        </>}
      </MapContainer>
    </div>}
    {role === "citizen" && <p className="mt-2 text-xs text-slate-500">Click three or more points in order around the parcel, then save. Boundaries use WGS84 coordinates and overlapping area is measured in the local UTM projection; parcels that only share an edge are allowed.</p>}
  </section>;
}
