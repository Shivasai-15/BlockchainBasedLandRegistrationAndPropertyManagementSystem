import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { apiBaseUrl, apiFetchJson } from "../api";
import { ApplicationStatusBadge, BlockchainStatusBadge } from "../components/StatusBadge";
import { imageForPropertyType, SHOWCASE_MARKETPLACE_LISTINGS } from "../data/sampleData";
import { CitizenDocuments, DocumentList } from "../Documents";
import { PropertyMap } from "../PropertyMap";
import { Link } from "../router";
import type {
  ApplicationStatus,
  BlockchainVerification,
  MarketplaceListing,
  Notice,
  Property,
  PurchaseInterest,
  Session,
  TaxRecord,
  TransferRequest,
} from "../types";

export function CitizenDashboardPage({ session }: { session: Session }) {
  const token = session.access_token;
  const [properties, setProperties] = useState<Property[]>([]);
  const [taxes, setTaxes] = useState<TaxRecord[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [transfers, setTransfers] = useState<TransferRequest[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    void Promise.all([
      apiFetchJson<Property[]>("/properties", token),
      apiFetchJson<TaxRecord[]>("/taxes/mine", token),
      apiFetchJson<Notice[]>("/notices", token),
      apiFetchJson<TransferRequest[]>("/ownership-transfers/mine", token),
    ])
      .then(([propData, taxData, noticeData, transferData]) => {
        setProperties(propData);
        setTaxes(taxData);
        setNotices(noticeData);
        setTransfers(transferData);
      })
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : "Unable to load dashboard."),
      );
  }, [token]);

  const draftCount = properties.filter((p) => p.application_status === "draft").length;
  const approvedCount = properties.filter((p) => p.application_status === "approved").length;
  const unpaidTaxCount = taxes.filter((t) => t.payment_status !== "paid").length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Citizen Portal
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
            Welcome back, {session.user.full_name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Overview of your land parcels, drafts, transfers, taxes, and official notices.
          </p>
        </div>
        <Link
          to="/draft-properties"
          className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800"
        >
          + New Draft Property
        </Link>
      </div>

      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Properties", value: properties.length, sub: `${approvedCount} approved`, to: "/properties" },
          { label: "Draft Properties", value: draftCount, sub: "Ready to edit & submit", to: "/draft-properties" },
          { label: "Active Transfers", value: transfers.length, sub: "Ownership requests", to: "/transfers" },
          { label: "Pending Taxes", value: unpaidTaxCount, sub: `${notices.length} notice(s)`, to: "/taxes" },
        ].map((card) => (
          <Link
            key={card.label}
            to={card.to}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-emerald-300 hover:shadow-md"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{card.label}</p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">{card.value}</p>
            <p className="mt-1 text-xs font-medium text-emerald-700">{card.sub} →</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Recent Properties</h2>
            <Link to="/properties" className="text-xs font-bold text-emerald-700 hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {properties.slice(0, 4).map((property) => (
              <div
                key={property.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={imageForPropertyType(property.property_type, property.id)}
                    alt={property.title}
                    className="h-12 w-16 rounded-lg object-cover"
                  />
                  <div>
                    <p className="font-bold text-slate-900">{property.title}</p>
                    <p className="text-xs text-slate-500">
                      {property.property_type} · {property.area_sq_meters} m²
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <ApplicationStatusBadge status={property.application_status} />
                  <BlockchainStatusBadge status={property.blockchain_status} />
                </div>
              </div>
            ))}
            {properties.length === 0 && (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                No properties yet. Start by creating a draft property.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Latest Notices</h2>
            <Link to="/notices" className="text-xs font-bold text-emerald-700 hover:underline">
              All notices
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {notices.slice(0, 3).map((notice) => (
              <article key={notice.id} className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-sm font-bold text-slate-900">{notice.title}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {notice.property_title ?? "All citizens"} ·{" "}
                  {new Date(notice.created_at).toLocaleDateString()}
                </p>
                <p className="mt-2 line-clamp-2 text-xs text-slate-600">{notice.body}</p>
              </article>
            ))}
            {notices.length === 0 && (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                No notices published yet.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export function DraftPropertiesPage({ token }: { token: string }) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [editing, setEditing] = useState<Property | null>(null);
  const [showCreate, setShowCreate] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [refreshTick, setRefreshTick] = useState(0);
  const load = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    let active = true;
    void apiFetchJson<Property[]>("/properties", token)
      .then((data) => {
        if (!active) return;
        setProperties(data);
        setError("");
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Unable to load draft properties.");
      });
    return () => {
      active = false;
    };
  }, [token, refreshTick]);

  const drafts = properties.filter((item) => item.application_status === "draft");

  async function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    setSaving(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = {
      title: String(form.get("title") ?? ""),
      property_type: String(form.get("propertyType") ?? ""),
      address: String(form.get("address") ?? ""),
      area_sq_meters: Number(form.get("area")),
      description: String(form.get("description") ?? "") || null,
    };
    const path = editing ? `/properties/${editing.id}` : "/properties";

    try {
      const saved = await apiFetchJson<Property>(
        path,
        token,
        { method: editing ? "PUT" : "POST", body: JSON.stringify(payload) },
        "Unable to save draft property.",
      );
      setMessage(editing ? `Updated draft "${saved.title}".` : `Created draft "${saved.title}".`);
      setEditing(null);
      formElement.reset();
      await load();
      window.dispatchEvent(new Event("land-registry-properties-updated"));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save draft property.");
    } finally {
      setSaving(false);
    }
  }

  async function submitApplication(property: Property) {
    setMessage("");
    setError("");
    try {
      await apiFetchJson(
        `/properties/${property.id}/registration`,
        token,
        { method: "POST" },
        "Unable to submit application.",
      );
      setMessage(`"${property.title}" was submitted for official registration review.`);
      if (editing?.id === property.id) setEditing(null);
      await load();
      window.dispatchEvent(new Event("land-registry-properties-updated"));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to submit application.");
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Preparation Workspace
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">Draft Properties</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create draft parcels, attach encrypted deeds, draw GIS boundaries, and submit when ready.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setShowCreate((prev) => !prev);
          }}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50"
        >
          {showCreate && !editing ? "Hide draft form" : "+ Create new draft"}
        </button>
      </div>

      {message && (
        <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      {(showCreate || editing) && (
        <form
          key={editing?.id ?? "new-draft"}
          onSubmit={saveDraft}
          className="mt-6 grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs md:grid-cols-2"
        >
          <div className="md:col-span-2 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">
              {editing ? `Edit draft: ${editing.title}` : "Create a new draft property"}
            </h2>
            {editing && (
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-sm font-semibold text-slate-600 underline"
              >
                Cancel edit
              </button>
            )}
          </div>

          <label className="block text-sm font-semibold text-slate-800">
            Property title <span className="text-rose-600">*</span>
            <input
              required
              name="title"
              minLength={3}
              maxLength={160}
              defaultValue={editing?.title ?? ""}
              placeholder="e.g., Green Acres Plot 12"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </label>

          <label className="block text-sm font-semibold text-slate-800">
            Property type <span className="text-rose-600">*</span>
            <input
              required
              name="propertyType"
              minLength={3}
              maxLength={60}
              defaultValue={editing?.property_type ?? ""}
              placeholder="Residential plot, Commercial, Agricultural..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </label>

          <label className="block text-sm font-semibold text-slate-800">
            Address <span className="text-rose-600">*</span>
            <input
              required
              name="address"
              minLength={10}
              maxLength={500}
              defaultValue={editing?.address ?? ""}
              placeholder="12 Green Acres Road, Pune, Maharashtra"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </label>

          <label className="block text-sm font-semibold text-slate-800">
            Area (m²) <span className="text-rose-600">*</span>
            <input
              required
              name="area"
              type="number"
              min="0.01"
              max="100000000"
              step="0.01"
              defaultValue={editing?.area_sq_meters ?? ""}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </label>

          <label className="md:col-span-2 block text-sm font-semibold text-slate-800">
            Description <span className="font-normal text-slate-500">(optional)</span>
            <textarea
              name="description"
              maxLength={2000}
              rows={3}
              defaultValue={editing?.description ?? ""}
              className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
          </label>

          <div className="md:col-span-2 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {saving ? "Saving..." : editing ? "Update draft" : "Save as draft"}
            </button>
          </div>
        </form>
      )}

      <section className="mt-8">
        <h2 className="text-xl font-bold text-slate-900">Your draft parcels ({drafts.length})</h2>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          {drafts.map((property) => (
            <article
              key={property.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{property.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {property.property_type} · {property.area_sq_meters} m²
                  </p>
                </div>
                <ApplicationStatusBadge status={property.application_status} />
              </div>
              <p className="mt-2 text-sm text-slate-600">{property.address}</p>
              {property.description && (
                <p className="mt-2 text-xs text-slate-500">{property.description}</p>
              )}
              <p className="mt-3 text-xs font-semibold text-slate-700">
                Attached documents: {property.documents.length}
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditing(property)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Edit details
                </button>
                <Link
                  to="/documents"
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Manage documents
                </Link>
                <button
                  type="button"
                  onClick={() => void submitApplication(property)}
                  className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  Submit for review
                </button>
              </div>
            </article>
          ))}
          {drafts.length === 0 && (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600 md:col-span-2">
              You have no draft properties right now. Use the form above to create one.
            </p>
          )}
        </div>
      </section>

      <PropertyMap token={token} role="citizen" />
    </div>
  );
}

export function MyPropertiesPage({ token }: { token: string }) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [filter, setFilter] = useState<"all" | ApplicationStatus>("all");
  const [verifications, setVerifications] = useState<Record<string, BlockchainVerification>>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    void apiFetchJson<Property[]>("/properties", token)
      .then((data) => {
        if (!active) return;
        setProperties(data);
        setError("");
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Unable to load properties.");
      });
    return () => {
      active = false;
    };
  }, [token, refreshTick]);

  async function verifyOnChain(propertyId: string) {
    setMessage("");
    setError("");
    try {
      const result = await apiFetchJson<BlockchainVerification>(
        `/properties/${propertyId}/blockchain-verification`,
        token,
        undefined,
        "Unable to check on-chain verification.",
      );
      setVerifications((prev) => ({ ...prev, [propertyId]: result }));
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to check on-chain verification.",
      );
    }
  }

  const filtered =
    filter === "all"
      ? properties
      : properties.filter((item) => item.application_status === filter);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Portfolio
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">My Properties</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track registration status, inspect QR codes, and verify blockchain integrity.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "draft", "submitted", "approved", "rejected"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                filter === tab
                  ? "bg-emerald-700 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tab}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
            className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>
      </div>

      {message && (
        <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {filtered.map((property) => {
          const chainCheck = verifications[property.id];
          return (
            <article
              key={property.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <div className="relative h-44 bg-slate-100">
                <img
                  src={imageForPropertyType(property.property_type, property.id)}
                  alt={property.title}
                  className="h-full w-full object-cover"
                />
                <div className="absolute right-3 top-3 flex gap-2">
                  <ApplicationStatusBadge status={property.application_status} />
                  <BlockchainStatusBadge status={property.blockchain_status} />
                </div>
              </div>

              <div className="p-6">
                <h2 className="text-xl font-bold text-slate-900">{property.title}</h2>
                <p className="mt-1 text-sm text-slate-600">
                  {property.property_type} · {property.area_sq_meters} m²
                </p>
                <p className="mt-1 text-sm text-slate-600">{property.address}</p>

                {property.decision_remark && (
                  <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                    <strong>Official remark:</strong> {property.decision_remark}
                  </p>
                )}

                {property.blockchain_transaction_hash && (
                  <p className="mt-3 break-all font-mono text-xs text-slate-500">
                    Tx: {property.blockchain_transaction_hash}
                  </p>
                )}

                {chainCheck && (
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                    On-chain registered: <strong>{chainCheck.registered ? "Yes" : "No"}</strong> ·
                    Manifest integrity:{" "}
                    <strong>{chainCheck.integrity_verified ? "Verified" : "Unverified"}</strong>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {property.application_status === "draft" && (
                    <Link
                      to="/draft-properties"
                      className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Edit / Submit Draft
                    </Link>
                  )}
                  {property.blockchain_status === "confirmed" && (
                    <button
                      type="button"
                      onClick={() => void verifyOnChain(property.id)}
                      className="rounded-lg border border-emerald-700 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50"
                    >
                      Verify on-chain integrity
                    </button>
                  )}
                </div>

                <div className="mt-5 flex items-center gap-4 border-t border-slate-100 pt-4">
                  <img
                    src={`${apiBaseUrl}/verification/${encodeURIComponent(property.verification_token)}/qr`}
                    alt={`Verification QR code for ${property.title}`}
                    width="88"
                    height="88"
                    className="rounded-lg border border-slate-200"
                  />
                  <div>
                    <p className="text-sm font-bold text-slate-900">Public Verification QR</p>
                    <p className="text-xs text-slate-500">
                      Safe public link omitting owner identity & documents.
                    </p>
                    <a
                      href={`/verify/${encodeURIComponent(property.verification_token)}`}
                      className="mt-1 inline-block text-xs font-bold text-emerald-700 underline"
                    >
                      Open verification page →
                    </a>
                  </div>
                </div>
              </div>
            </article>
          );
        })}

        {filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center md:col-span-2">
            <p className="text-sm text-slate-600">No properties match this filter.</p>
            <Link
              to="/draft-properties"
              className="mt-3 inline-block rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white"
            >
              Create a draft property
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export function DocumentsPage({ token }: { token: string }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
          Encrypted Storage
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">Property Documents</h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload supporting deeds (PDF, JPEG, PNG). Files are encrypted with AES-256-GCM before IPFS storage.
        </p>
      </div>
      <CitizenDocuments token={token} />
    </div>
  );
}

export function CitizenMapPage({ token }: { token: string }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
          Spatial GIS
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">Property Boundary Map</h1>
        <p className="mt-1 text-sm text-slate-600">
          Inspect your parcels and trace draft polygons validated against PostGIS UTM overlap rules.
        </p>
      </div>
      <PropertyMap token={token} role="citizen" />
    </div>
  );
}

export function MarketplacePage({ session }: { session: Session | null }) {
  const token = session?.access_token;
  const isCitizen = session?.user.role === "citizen";
  const [properties, setProperties] = useState<Property[]>([]);
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [myInterests, setMyInterests] = useState<PurchaseInterest[]>([]);
  const [listingInterests, setListingInterests] = useState<Record<string, PurchaseInterest[]>>({});
  const [interestNotes, setInterestNotes] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [refreshTick, setRefreshTick] = useState(0);
  const load = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    if (!token || !isCitizen) return;
    let active = true;
    void Promise.all([
      apiFetchJson<Property[]>("/properties", token),
      apiFetchJson<MarketplaceListing[]>("/marketplace/listings", token),
      apiFetchJson<PurchaseInterest[]>("/marketplace/listings/my/interests", token),
    ])
      .then(([propData, listingData, interestData]) => {
        if (!active) return;
        setProperties(propData);
        setListings(listingData);
        setMyInterests(interestData);
        setError("");
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Unable to load marketplace.");
      });
    return () => {
      active = false;
    };
  }, [isCitizen, token, refreshTick]);

  const ownedPropertyIds = useMemo(() => new Set(properties.map((p) => p.id)), [properties]);
  const ownedApproved = properties.filter((p) => p.application_status === "approved");

  async function publishListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setMessage("");
    setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      await apiFetchJson(
        "/marketplace/listings",
        token,
        {
          method: "POST",
          body: JSON.stringify({
            property_id: String(form.get("property_id")),
            asking_price: Number(form.get("asking_price")),
          }),
        },
        "Unable to publish listing.",
      );
      formElement.reset();
      setMessage("Property published to the live marketplace.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to publish listing.");
    }
  }

  async function closeListing(listingId: string) {
    if (!token) return;
    setMessage("");
    setError("");
    try {
      await apiFetchJson(`/marketplace/listings/${listingId}`, token, { method: "DELETE" });
      setMessage("Marketplace listing closed.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to close listing.");
    }
  }

  async function expressInterest(listingId: string) {
    if (!token) return;
    setMessage("");
    setError("");
    try {
      await apiFetchJson(
        `/marketplace/listings/${listingId}/interest`,
        token,
        {
          method: "POST",
          body: JSON.stringify({ message: interestNotes[listingId]?.trim() || null }),
        },
        "Unable to submit purchase interest.",
      );
      setMessage("Purchase interest submitted to the seller.");
      setInterestNotes((prev) => ({ ...prev, [listingId]: "" }));
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to submit purchase interest.");
    }
  }

  async function loadSellerInterests(listingId: string) {
    if (!token) return;
    try {
      const data = await apiFetchJson<PurchaseInterest[]>(
        `/marketplace/listings/${listingId}/interests`,
        token,
      );
      setListingInterests((prev) => ({ ...prev, [listingId]: data }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load buyer inquiries.");
    }
  }

  const filteredLive = listings.filter((item) => {
    const matchesSearch =
      !search.trim() ||
      item.property_title.toLowerCase().includes(search.toLowerCase()) ||
      item.address.toLowerCase().includes(search.toLowerCase());
    const matchesType =
      typeFilter === "all" || item.property_type.toLowerCase().includes(typeFilter.toLowerCase());
    return matchesSearch && matchesType;
  });

  const filteredShowcase = SHOWCASE_MARKETPLACE_LISTINGS.filter((item) => {
    const matchesSearch =
      !search.trim() ||
      item.property_title.toLowerCase().includes(search.toLowerCase()) ||
      item.address.toLowerCase().includes(search.toLowerCase());
    const matchesType =
      typeFilter === "all" || item.property_type.toLowerCase().includes(typeFilter.toLowerCase());
    return matchesSearch && matchesType;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Property Exchange
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">Property Marketplace</h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse verified land parcels, publish approved properties, and connect with buyers.
            Payments are not collected online.
          </p>
        </div>
        {!session && (
          <Link
            to="/login"
            className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white"
          >
            Sign in to list or express interest
          </Link>
        )}
      </div>

      {message && (
        <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by title or location..."
          aria-label="Search marketplace listings"
          className="min-w-60 flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
        />
        <select
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
          aria-label="Filter by property type"
          className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
        >
          <option value="all">All property types</option>
          <option value="residential">Residential</option>
          <option value="plot">Land / Plot</option>
          <option value="commercial">Commercial</option>
          <option value="agricultural">Agricultural</option>
        </select>
      </div>

      {isCitizen && (
        <section className="mt-6 grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={publishListing}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5"
          >
            <h2 className="text-lg font-bold text-slate-900">List an approved property</h2>
            <label className="mt-4 block text-sm font-semibold text-slate-800">
              Approved property <span className="text-rose-600">*</span>
              <select
                name="property_id"
                required
                disabled={ownedApproved.length === 0}
                className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
              >
                {ownedApproved.map((property) => (
                  <option key={property.id} value={property.id}>
                    {property.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="mt-3 block text-sm font-semibold text-slate-800">
              Asking price <span className="text-rose-600">*</span>
              <input
                name="asking_price"
                type="number"
                min="0.01"
                step="0.01"
                required
                className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
              />
            </label>
            <button
              type="submit"
              disabled={ownedApproved.length === 0}
              className="mt-4 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
            >
              Publish listing
            </button>
            {ownedApproved.length === 0 && (
              <p className="mt-2 text-xs text-slate-500">
                Only officially approved properties can be listed.
              </p>
            )}
          </form>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
            <h2 className="text-lg font-bold text-slate-900">
              My sent purchase interests ({myInterests.length})
            </h2>
            <div className="mt-4 max-h-52 space-y-2.5 overflow-y-auto">
              {myInterests.map((interest) => (
                <div
                  key={interest.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-sm"
                >
                  <div>
                    <p className="font-bold text-slate-900">{interest.property_title}</p>
                    {interest.message && (
                      <p className="text-xs text-slate-600">Note: {interest.message}</p>
                    )}
                  </div>
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold capitalize text-amber-800">
                    {interest.status}
                  </span>
                </div>
              ))}
              {myInterests.length === 0 && (
                <p className="text-sm text-slate-500">
                  You have not expressed interest in any live listings yet.
                </p>
              )}
            </div>
          </section>
        </section>
      )}

      {isCitizen && (
        <section className="mt-10">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900">
              Live Registry Listings ({filteredLive.length})
            </h2>
            <button
              type="button"
              onClick={() => void load()}
              className="text-sm font-bold text-emerald-700 underline"
            >
              Refresh
            </button>
          </div>
          <div className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredLive.map((listing) => {
              const isSeller = ownedPropertyIds.has(listing.property_id);
              const received = listingInterests[listing.id];
              return (
                <article
                  key={listing.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
                >
                  <div className="relative h-48 bg-slate-100">
                    <img
                      src={imageForPropertyType(listing.property_type, listing.id)}
                      alt={listing.property_title}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white">
                      {isSeller ? "Your Active Listing" : "Verified Live Listing"}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      {listing.property_type}
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-slate-900">
                      {listing.property_title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">{listing.address}</p>
                    <p className="mt-3 text-xl font-extrabold text-slate-900">
                      ₹{listing.asking_price.toLocaleString("en-IN")}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{listing.area_sq_meters} m²</p>
                    {listing.description && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {listing.description}
                      </p>
                    )}

                    <div className="mt-auto pt-4">
                      {isSeller ? (
                        <div className="space-y-2 border-t border-slate-100 pt-3">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => void loadSellerInterests(listing.id)}
                              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                            >
                              View buyer inquiries
                            </button>
                            <button
                              type="button"
                              onClick={() => void closeListing(listing.id)}
                              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                            >
                              Close listing
                            </button>
                          </div>
                          {received && (
                            <div className="rounded-xl bg-slate-50 p-3 text-xs">
                              {received.length === 0 ? (
                                <p className="text-slate-500">No inquiries yet.</p>
                              ) : (
                                <ul className="space-y-2">
                                  {received.map((item) => (
                                    <li key={item.id}>
                                      <strong>{item.buyer_name}</strong> ({item.buyer_email})
                                      {item.message ? `: "${item.message}"` : ""}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2 border-t border-slate-100 pt-3">
                          <input
                            value={interestNotes[listing.id] ?? ""}
                            onChange={(event) =>
                              setInterestNotes((prev) => ({
                                ...prev,
                                [listing.id]: event.target.value,
                              }))
                            }
                            placeholder="Optional message to seller..."
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => void expressInterest(listing.id)}
                            className="w-full rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                          >
                            Express purchase interest
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
            {filteredLive.length === 0 && (
              <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600 md:col-span-3">
                No live marketplace listings match your filter yet. Publish an approved property above
                or explore the sample showcase listings below.
              </p>
            )}
          </div>
        </section>
      )}

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Sample Property Showcase</h2>
            <p className="mt-1 text-xs text-slate-500">
              Visual preview cards with sample property data for demonstration purposes.
            </p>
          </div>
        </div>
        <div className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {filteredShowcase.map((listing) => (
            <article
              key={listing.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <div className="relative h-44 bg-slate-100">
                <img
                  src={listing.image}
                  alt={listing.property_title}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-3 top-3 rounded-full bg-slate-950/80 px-2.5 py-1 text-[11px] font-bold text-white">
                  {listing.verified_badge}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  {listing.property_type}
                </p>
                <h3 className="mt-1 text-base font-bold text-slate-900">
                  {listing.property_title}
                </h3>
                <p className="mt-1 text-xs text-slate-500">{listing.address}</p>
                <p className="mt-3 text-lg font-extrabold text-slate-900">
                  ₹{listing.asking_price.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {listing.area_sq_meters} m² · {listing.parcel_code}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{listing.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export function TransfersPage({ token }: { token: string }) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [transfers, setTransfers] = useState<TransferRequest[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [refreshTick, setRefreshTick] = useState(0);
  const load = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      apiFetchJson<Property[]>("/properties", token),
      apiFetchJson<TransferRequest[]>("/ownership-transfers/mine", token),
    ])
      .then(([propData, transferData]) => {
        if (!active) return;
        setProperties(propData);
        setTransfers(transferData);
        setError("");
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Unable to load transfers.");
      });
    return () => {
      active = false;
    };
  }, [token, refreshTick]);

  const ownedApproved = properties.filter((p) => p.application_status === "approved");

  async function requestTransfer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      await apiFetchJson(
        "/ownership-transfers",
        token,
        {
          method: "POST",
          body: JSON.stringify({
            property_id: String(form.get("property_id")),
            target_owner_email: String(form.get("target_owner_email")),
          }),
        },
        "Unable to submit ownership-transfer request.",
      );
      formElement.reset();
      setMessage("Ownership-transfer request submitted for official review.");
      await load();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to submit ownership-transfer request.",
      );
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
          Title Conveyance
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">Ownership Transfers</h1>
        <p className="mt-1 text-sm text-slate-600">
          Transfer approved properties to another citizen. Ownership changes only after official approval and blockchain confirmation.
        </p>
      </div>

      {message && (
        <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={requestTransfer}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5"
        >
          <h2 className="text-lg font-bold text-slate-900">Request ownership transfer</h2>
          <label className="mt-4 block text-sm font-semibold text-slate-800">
            Approved property <span className="text-rose-600">*</span>
            <select
              name="property_id"
              required
              disabled={ownedApproved.length === 0}
              className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
            >
              {ownedApproved.map((property) => (
                <option key={property.id} value={property.id}>
                  {property.title}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-3 block text-sm font-semibold text-slate-800">
            Recipient citizen email <span className="text-rose-600">*</span>
            <input
              name="target_owner_email"
              type="email"
              required
              maxLength={320}
              className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={ownedApproved.length === 0}
            className="mt-4 w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            Submit transfer request
          </button>
        </form>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Transfer history</h2>
            <button
              type="button"
              onClick={() => void load()}
              className="text-xs font-bold text-emerald-700 underline"
            >
              Refresh
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {transfers.map((transfer) => (
              <article key={transfer.id} className="rounded-xl bg-slate-50 p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-slate-900">{transfer.property_title}</p>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold capitalize ring-1 ring-slate-200">
                    {transfer.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  From {transfer.requester_name} → {transfer.target_owner_name} (
                  {transfer.target_owner_email})
                </p>
                {transfer.decision_remark && (
                  <p className="mt-2 text-xs text-slate-700">
                    <strong>Remark:</strong> {transfer.decision_remark}
                  </p>
                )}
                {transfer.blockchain_transaction_hash && (
                  <p className="mt-2 break-all font-mono text-xs text-slate-500">
                    Tx: {transfer.blockchain_transaction_hash}
                  </p>
                )}
                {transfer.blockchain_error && (
                  <p className="mt-2 text-xs text-rose-700">{transfer.blockchain_error}</p>
                )}
              </article>
            ))}
            {transfers.length === 0 && (
              <p className="text-sm text-slate-500">No ownership-transfer requests yet.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export function TaxesPage({ token }: { token: string }) {
  const [taxes, setTaxes] = useState<TaxRecord[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    void apiFetchJson<TaxRecord[]>("/taxes/mine", token)
      .then(setTaxes)
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : "Unable to load tax records."),
      );
  }, [token]);

  const unpaidTotal = taxes
    .filter((t) => t.payment_status !== "paid")
    .reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Municipal Assessment
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">Property Taxes</h1>
          <p className="mt-1 text-sm text-slate-600">
            Annual tax assessments for properties currently owned by your account.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-3 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Outstanding balance</p>
          <p className="text-xl font-extrabold text-slate-900">
            ₹{unpaidTotal.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-6 space-y-3">
        {taxes.map((tax) => (
          <article
            key={tax.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div>
              <h2 className="font-bold text-slate-900">{tax.property_title}</h2>
              <p className="text-xs text-slate-500">Tax Year {tax.tax_year}</p>
            </div>
            <div className="flex items-center gap-4">
              <p className="text-lg font-extrabold text-slate-900">
                ₹{tax.amount.toLocaleString("en-IN")}
              </p>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                  tax.payment_status === "paid"
                    ? "bg-emerald-50 text-emerald-800"
                    : tax.payment_status === "overdue"
                      ? "bg-rose-50 text-rose-800"
                      : "bg-amber-50 text-amber-800"
                }`}
              >
                {tax.payment_status}
              </span>
            </div>
          </article>
        ))}
        {taxes.length === 0 && !error && (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
            No property tax records are currently assigned to your properties.
          </p>
        )}
      </div>
    </div>
  );
}

export function NoticesPage({ token }: { token: string }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    void apiFetchJson<Notice[]>("/notices", token)
      .then(setNotices)
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : "Unable to load notices."),
      );
  }, [token]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
          Official Bulletins
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">Government Notices</h1>
        <p className="mt-1 text-sm text-slate-600">
          Public announcements and property-specific notices issued by registry officials.
        </p>
      </div>

      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-6 space-y-4">
        {notices.map((notice) => (
          <article
            key={notice.id}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900">{notice.title}</h2>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                {notice.property_title ?? "All Citizens"}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Published {new Date(notice.created_at).toLocaleString()}
            </p>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {notice.body}
            </p>
          </article>
        ))}
        {notices.length === 0 && !error && (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
            No government notices are currently available.
          </p>
        )}
      </div>
    </div>
  );
}

export { DocumentList };
