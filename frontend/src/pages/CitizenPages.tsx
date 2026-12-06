import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { apiBaseUrl, apiFetchJson } from "../api";
import {
  ArrowLeftRightIcon,
  ArrowRightIcon,
  BellIcon,
  BuildingIcon,
  CheckCircleIcon,
  CoinsIcon,
  DownloadIcon,
  FileTextIcon,
  LandmarkIcon,
  LayersIcon,
  MapPinIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  ShieldCheckIcon,
} from "../components/Icons";
import {
  ApplicationStatusBadge,
  BlockchainStatusBadge,
  TaxStatusBadge,
  TransferStatusBadge,
} from "../components/StatusBadge";
import {
  AlertBanner,
  CopyValueButton,
  EmptyState,
  PageHeader,
  StatCard,
} from "../components/UI";
import { imageForPropertyType, SHOWCASE_MARKETPLACE_LISTINGS } from "../data/sampleData";
import { CitizenDocuments, DocumentList } from "../Documents";
import { formatCurrencyAmount, loadUserPreferences } from "../preferences";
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
      <PageHeader
        eyebrow="Citizen Portal"
        title={`Welcome back, ${session.user.full_name}`}
        description="Overview of your land parcels, drafts, encrypted deeds, ownership transfers, taxes, and official notices."
        actions={
          <>
            <Link
              to="/documents"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
            >
              <FileTextIcon size={15} />
              <span>Upload Deeds</span>
            </Link>
            <Link
              to="/draft-properties"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900"
            >
              <PlusIcon size={15} />
              <span>New Draft Property</span>
            </Link>
          </>
        }
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-fade-up">
        <StatCard
          label="Total Properties"
          value={properties.length}
          sub={`${approvedCount} approved`}
          icon={<BuildingIcon size={18} />}
          to="/properties"
          tone="emerald"
        />
        <StatCard
          label="Draft Parcels"
          value={draftCount}
          sub="Edit & submit drafts"
          icon={<LayersIcon size={18} />}
          to="/draft-properties"
          tone="teal"
        />
        <StatCard
          label="Transfer Requests"
          value={transfers.length}
          sub="Track conveyance"
          icon={<ArrowLeftRightIcon size={18} />}
          to="/transfers"
          tone="slate"
        />
        <StatCard
          label="Pending Taxes"
          value={unpaidTaxCount}
          sub={`${notices.length} notice(s) received`}
          icon={<CoinsIcon size={18} />}
          to="/taxes"
          tone={unpaidTaxCount > 0 ? "amber" : "emerald"}
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Recent Properties</h2>
              <p className="text-xs text-slate-500">Latest parcels in your portfolio</p>
            </div>
            <Link
              to="/properties"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:underline"
            >
              <span>View all</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {properties.slice(0, 4).map((property) => (
              <div
                key={property.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3.5 transition hover:border-emerald-200 hover:bg-white"
              >
                <div className="flex items-center gap-3.5">
                  <img
                    src={imageForPropertyType(property.property_type, property.id)}
                    alt={property.title}
                    className="h-14 w-20 rounded-xl object-cover shadow-2xs"
                  />
                  <div>
                    <p className="font-bold text-slate-900">{property.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {property.property_type} ·{" "}
                      <span className="tabular-nums">{property.area_sq_meters} m²</span>
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <ApplicationStatusBadge status={property.application_status} />
                  <BlockchainStatusBadge status={property.blockchain_status} />
                </div>
              </div>
            ))}
            {properties.length === 0 && (
              <EmptyState
                icon={<BuildingIcon size={20} />}
                title="No properties registered yet"
                description="Start by drafting a parcel, attaching encrypted supporting deeds, and plotting its boundary."
                action={
                  <Link
                    to="/draft-properties"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white"
                  >
                    <PlusIcon size={14} /> Create first draft
                  </Link>
                }
              />
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Latest Notices</h2>
              <p className="text-xs text-slate-500">Official bulletins &amp; parcel updates</p>
            </div>
            <Link
              to="/notices"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:underline"
            >
              <span>All notices</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {notices.slice(0, 3).map((notice) => (
              <article
                key={notice.id}
                className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-4 transition hover:bg-white"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">{notice.title}</p>
                  <BellIcon size={14} className="text-emerald-700" />
                </div>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  {notice.property_title ?? "All citizens"} ·{" "}
                  {new Date(notice.created_at).toLocaleDateString()}
                </p>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {notice.body}
                </p>
              </article>
            ))}
            {notices.length === 0 && (
              <EmptyState
                icon={<BellIcon size={20} />}
                title="No notices yet"
                description="Official announcements and property-specific bulletins will appear here."
              />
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
      load();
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
      load();
      window.dispatchEvent(new Event("land-registry-properties-updated"));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to submit application.");
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Preparation Workspace"
        title="Draft Properties"
        description="Create draft parcels, attach encrypted deeds, draw PostGIS boundaries, and submit when ready."
        actions={
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setShowCreate((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
          >
            <PlusIcon size={15} />
            <span>{showCreate && !editing ? "Hide draft form" : "Create new draft"}</span>
          </button>
        }
      />

      {/* Workflow guide bar */}
      <div className="mb-6 grid gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-xs sm:grid-cols-4">
        {[
          "1. Save parcel metadata",
          "2. Upload encrypted deeds",
          "3. Trace GIS boundary (optional)",
          "4. Submit for official review",
        ].map((step) => (
          <div
            key={step}
            className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 font-semibold text-slate-700"
          >
            <CheckCircleIcon size={14} className="text-emerald-700" />
            <span>{step}</span>
          </div>
        ))}
      </div>

      {message && <AlertBanner tone="success">{message}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {(showCreate || editing) && (
        <form
          key={editing?.id ?? "new-draft"}
          onSubmit={saveDraft}
          className="mb-8 grid gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm md:grid-cols-2"
        >
          <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {editing ? `Edit draft: ${editing.title}` : "Create a new draft property"}
              </h2>
              <p className="text-xs text-slate-500">
                Fields marked <span className="font-bold text-rose-600">*</span> are required.
              </p>
            </div>
            {editing && (
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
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
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-emerald-600 focus:outline-none"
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
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-emerald-600 focus:outline-none"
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
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-emerald-600 focus:outline-none"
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
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-emerald-600 focus:outline-none"
            />
          </label>

          <label className="md:col-span-2 block text-sm font-semibold text-slate-800">
            Description <span className="font-normal text-slate-500">(optional)</span>
            <textarea
              name="description"
              maxLength={2000}
              rows={3}
              defaultValue={editing?.description ?? ""}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm transition focus:border-emerald-600 focus:outline-none"
            />
          </label>

          <div className="md:col-span-2 flex flex-wrap gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-900 disabled:opacity-60"
            >
              <span>{saving ? "Saving..." : editing ? "Update draft" : "Save as draft"}</span>
            </button>
          </div>
        </form>
      )}

      <section>
        <h2 className="text-xl font-bold text-slate-900">Your draft parcels ({drafts.length})</h2>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          {drafts.map((property) => (
            <article
              key={property.id}
              className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition hover:border-emerald-300/80 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{property.title}</h3>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {property.property_type} ·{" "}
                    <span className="tabular-nums">{property.area_sq_meters} m²</span>
                  </p>
                </div>
                <ApplicationStatusBadge status={property.application_status} />
              </div>
              <p className="mt-3 flex items-start gap-1.5 text-sm text-slate-600">
                <MapPinIcon size={14} className="mt-0.5 text-slate-400" />
                <span>{property.address}</span>
              </p>
              {property.description && (
                <p className="mt-2 text-xs leading-relaxed text-slate-500">
                  {property.description}
                </p>
              )}
              <div className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                <FileTextIcon size={13} />
                <span>Attached documents: {property.documents.length}</span>
              </div>
              <div className="mt-5 flex flex-wrap gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditing(property)}
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  Edit details
                </button>
                <Link
                  to="/documents"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  <FileTextIcon size={13} />
                  <span>Manage documents</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void submitApplication(property)}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-900"
                >
                  <span>Submit for review</span>
                  <ArrowRightIcon size={13} />
                </button>
              </div>
            </article>
          ))}
          {drafts.length === 0 && (
            <div className="md:col-span-2">
              <EmptyState
                icon={<LayersIcon size={22} />}
                title="No draft properties right now"
                description="Use the form above to save a new draft property before attaching deeds and submitting."
              />
            </div>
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
  const [error, setError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);
  const compact = loadUserPreferences().compactCards;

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
      <PageHeader
        eyebrow="Portfolio"
        title="My Properties"
        description="Track registration status, inspect public QR capability links, and verify on-chain manifest integrity."
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            {(["all", "draft", "submitted", "approved", "rejected"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                  filter === tab
                    ? "bg-emerald-800 text-white shadow-2xs"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {tab}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setRefreshTick((t) => t + 1)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-slate-50"
            >
              <RefreshIcon size={12} />
              <span>Refresh</span>
            </button>
          </div>
        }
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <div className={`grid md:grid-cols-2 ${compact ? "gap-4" : "gap-6"}`}>
        {filtered.map((property) => {
          const chainCheck = verifications[property.id];
          const qrImageUrl = `${apiBaseUrl}/verification/${encodeURIComponent(property.verification_token)}/qr`;
          return (
            <article
              key={property.id}
              className="group overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition duration-200 hover:border-emerald-300/80 hover:shadow-md"
            >
              <div className="relative h-48 overflow-hidden bg-slate-100">
                <img
                  src={imageForPropertyType(property.property_type, property.id)}
                  alt={property.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent" />
                <div className="absolute right-3 top-3 flex flex-wrap gap-1.5">
                  <ApplicationStatusBadge status={property.application_status} />
                  <BlockchainStatusBadge status={property.blockchain_status} />
                </div>
              </div>

              <div className={compact ? "p-4" : "p-6"}>
                <h2 className="text-xl font-bold text-slate-900">{property.title}</h2>
                <p className="mt-1 text-sm font-medium text-slate-600">
                  {property.property_type} ·{" "}
                  <span className="tabular-nums">{property.area_sq_meters} m²</span>
                </p>
                <p className="mt-1.5 flex items-start gap-1.5 text-sm text-slate-500">
                  <MapPinIcon size={14} className="mt-0.5 text-slate-400" />
                  <span>{property.address}</span>
                </p>

                {property.decision_remark && (
                  <p className="mt-3.5 rounded-xl border border-slate-200/70 bg-slate-50 p-3 text-xs text-slate-700">
                    <strong className="text-slate-900">Official remark:</strong>{" "}
                    {property.decision_remark}
                  </p>
                )}

                {property.blockchain_transaction_hash && (
                  <div className="mt-3.5 flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50 px-3 py-2">
                    <p className="min-w-0 flex-1 truncate font-mono text-xs text-slate-600">
                      Tx: {property.blockchain_transaction_hash}
                    </p>
                    <CopyValueButton value={property.blockchain_transaction_hash} label="Tx" />
                  </div>
                )}

                {chainCheck && (
                  <div className="mt-3.5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
                    <ShieldCheckIcon size={16} className="text-emerald-700" />
                    <span>
                      On-chain registered: <strong>{chainCheck.registered ? "Yes" : "No"}</strong>{" "}
                      · Manifest integrity:{" "}
                      <strong>{chainCheck.integrity_verified ? "Verified" : "Unverified"}</strong>
                    </span>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {property.application_status === "draft" && (
                    <Link
                      to="/draft-properties"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-900"
                    >
                      <span>Edit / Submit Draft</span>
                    </Link>
                  )}
                  {property.blockchain_status === "confirmed" && (
                    <button
                      type="button"
                      onClick={() => void verifyOnChain(property.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700/40 bg-emerald-50/50 px-3.5 py-2 text-xs font-bold text-emerald-900 transition hover:bg-emerald-800 hover:text-white"
                    >
                      <ShieldCheckIcon size={14} />
                      <span>Verify on-chain integrity</span>
                    </button>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4">
                  <img
                    src={qrImageUrl}
                    alt={`Verification QR code for ${property.title}`}
                    width="84"
                    height="84"
                    className="rounded-xl border border-slate-200 bg-white p-1"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900">Public Verification QR</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Safe public link omitting owner identity &amp; documents.
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <a
                        href={`/verify/${encodeURIComponent(property.verification_token)}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:underline"
                      >
                        <span>Open verification page</span>
                        <ArrowRightIcon size={12} />
                      </a>
                      <CopyValueButton value={property.verification_token} label="Token" />
                      <a
                        href={qrImageUrl}
                        download={`qr-${property.verification_token}.png`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:border-emerald-300 hover:text-emerald-800"
                      >
                        <DownloadIcon size={11} />
                        <span>QR PNG</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          );
        })}

        {filtered.length === 0 && (
          <div className="md:col-span-2">
            <EmptyState
              icon={<BuildingIcon size={22} />}
              title="No properties match this filter"
              description="Try another filter tab or draft a new parcel to get started."
              action={
                <Link
                  to="/draft-properties"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white"
                >
                  <PlusIcon size={14} /> Create a draft property
                </Link>
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function DocumentsPage({ token }: { token: string }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Encrypted Storage"
        title="Property Documents"
        description="Upload supporting deeds (PDF, JPEG, PNG up to 10 MB). Files are encrypted with AES-256-GCM before IPFS storage."
      />
      <CitizenDocuments token={token} />
    </div>
  );
}

export function CitizenMapPage({ token }: { token: string }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Spatial GIS"
        title="Property Boundary Map"
        description="Inspect your parcels and trace draft polygons validated against PostGIS UTM overlap rules."
      />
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
      load();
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
      load();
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
      load();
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
      <PageHeader
        eyebrow="Property Exchange"
        title="Property Marketplace"
        description="Browse verified land parcels, publish officially approved properties, and connect with prospective buyers. Payments are not processed online."
        actions={
          !session ? (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-900"
            >
              <span>Sign in to list or express interest</span>
              <ArrowRightIcon size={15} />
            </Link>
          ) : undefined
        }
      />

      {message && <AlertBanner tone="success">{message}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="relative min-w-60 flex-1">
          <SearchIcon
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by title or location..."
            aria-label="Search marketplace listings"
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm focus:border-emerald-600 focus:outline-none"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
          aria-label="Filter by property type"
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium focus:border-emerald-600 focus:outline-none"
        >
          <option value="all">All property types</option>
          <option value="residential">Residential</option>
          <option value="plot">Land / Plot</option>
          <option value="commercial">Commercial</option>
          <option value="agricultural">Agricultural</option>
        </select>
      </div>

      {isCitizen && (
        <section className="mb-10 grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={publishListing}
            className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-5"
          >
            <h2 className="text-lg font-bold text-slate-900">List an approved property</h2>
            <label className="mt-4 block text-sm font-semibold text-slate-800">
              Approved property <span className="text-rose-600">*</span>
              <select
                name="property_id"
                required
                disabled={ownedApproved.length === 0}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm focus:border-emerald-600 focus:outline-none disabled:opacity-60"
              >
                {ownedApproved.map((property) => (
                  <option key={property.id} value={property.id}>
                    {property.title}
                  </option>
                ))}
                {ownedApproved.length === 0 && (
                  <option value="">No approved properties available</option>
                )}
              </select>
            </label>
            <label className="mt-3.5 block text-sm font-semibold text-slate-800">
              Asking price <span className="text-rose-600">*</span>
              <input
                name="asking_price"
                type="number"
                min="0.01"
                step="0.01"
                required
                placeholder="7500000"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={ownedApproved.length === 0}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-900 disabled:opacity-50"
            >
              <LandmarkIcon size={15} />
              <span>Publish listing</span>
            </button>
            {ownedApproved.length === 0 && (
              <p className="mt-2.5 text-xs text-slate-500">
                Only officially approved properties can be listed.
              </p>
            )}
          </form>

          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-7">
            <h2 className="text-lg font-bold text-slate-900">
              My sent purchase interests ({myInterests.length})
            </h2>
            <div className="mt-4 max-h-56 space-y-2.5 overflow-y-auto pr-1">
              {myInterests.map((interest) => (
                <div
                  key={interest.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50/75 p-3.5 text-sm"
                >
                  <div>
                    <p className="font-bold text-slate-900">{interest.property_title}</p>
                    {interest.message && (
                      <p className="mt-0.5 text-xs text-slate-600">Note: {interest.message}</p>
                    )}
                  </div>
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold capitalize text-amber-800 ring-1 ring-amber-300/60">
                    {interest.status}
                  </span>
                </div>
              ))}
              {myInterests.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-500">
                  You have not expressed interest in any live listings yet.
                </p>
              )}
            </div>
          </section>
        </section>
      )}

      {isCitizen && (
        <section className="mb-12">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900">
              Live Registry Listings ({filteredLive.length})
            </h2>
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-slate-50"
            >
              <RefreshIcon size={13} />
              <span>Refresh</span>
            </button>
          </div>
          <div className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredLive.map((listing) => {
              const isSeller = ownedPropertyIds.has(listing.property_id);
              const received = listingInterests[listing.id];
              return (
                <article
                  key={listing.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition duration-200 hover:border-emerald-300/80 hover:shadow-md"
                >
                  <div className="relative h-48 overflow-hidden bg-slate-100">
                    <img
                      src={imageForPropertyType(listing.property_type, listing.id)}
                      alt={listing.property_title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-emerald-800/95 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                      {isSeller ? "Your Active Listing" : "Verified Live Listing"}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      {listing.property_type}
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-slate-900">
                      {listing.property_title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">{listing.address}</p>
                    <div className="mt-3 flex items-baseline justify-between">
                      <p className="tabular-nums text-xl font-extrabold text-slate-900">
                        {formatCurrencyAmount(listing.asking_price)}
                      </p>
                      <span className="tabular-nums text-xs font-semibold text-slate-500">
                        {listing.area_sq_meters} m²
                      </span>
                    </div>
                    {listing.description && (
                      <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                        {listing.description}
                      </p>
                    )}

                    <div className="mt-auto pt-4">
                      {isSeller ? (
                        <div className="space-y-2.5 border-t border-slate-100 pt-3.5">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => void loadSellerInterests(listing.id)}
                              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                            >
                              View buyer inquiries
                            </button>
                            <button
                              type="button"
                              onClick={() => void closeListing(listing.id)}
                              className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                            >
                              Close listing
                            </button>
                          </div>
                          {received && (
                            <div className="rounded-xl border border-slate-200/70 bg-slate-50 p-3 text-xs">
                              {received.length === 0 ? (
                                <p className="text-slate-500">No inquiries yet.</p>
                              ) : (
                                <ul className="space-y-2">
                                  {received.map((item) => (
                                    <li key={item.id}>
                                      <strong className="text-slate-900">{item.buyer_name}</strong>{" "}
                                      ({item.buyer_email})
                                      {item.message ? `: "${item.message}"` : ""}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2 border-t border-slate-100 pt-3.5">
                          <input
                            value={interestNotes[listing.id] ?? ""}
                            onChange={(event) =>
                              setInterestNotes((prev) => ({
                                ...prev,
                                [listing.id]: event.target.value,
                              }))
                            }
                            placeholder="Optional message to seller..."
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => void expressInterest(listing.id)}
                            className="w-full rounded-xl bg-emerald-800 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-900"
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
              <div className="md:col-span-3">
                <EmptyState
                  icon={<LandmarkIcon size={22} />}
                  title="No live marketplace listings match your filter"
                  description="Publish an approved property above or browse the sample showcase listings below."
                />
              </div>
            )}
          </div>
        </section>
      )}

      <section>
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Sample Property Showcase</h2>
          <p className="mt-1 text-xs text-slate-500">
            Visual preview cards with sample property data for demonstration purposes.
          </p>
        </div>
        <div className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {filteredShowcase.map((listing) => (
            <article
              key={listing.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-emerald-300/80 hover:shadow-md"
            >
              <div className="relative h-44 overflow-hidden bg-slate-100">
                <img
                  src={listing.image}
                  alt={listing.property_title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-slate-950/80 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                  {listing.verified_badge}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  {listing.property_type}
                </p>
                <h3 className="mt-1 text-base font-bold text-slate-900">
                  {listing.property_title}
                </h3>
                <p className="mt-1 text-xs text-slate-500">{listing.address}</p>
                <p className="mt-3 tabular-nums text-lg font-extrabold text-slate-900">
                  {formatCurrencyAmount(listing.asking_price)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  <span className="tabular-nums">{listing.area_sq_meters} m²</span> ·{" "}
                  <span className="font-mono">{listing.parcel_code}</span>
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                  {listing.description}
                </p>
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
      load();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to submit ownership-transfer request.",
      );
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Title Conveyance"
        title="Ownership Transfers"
        description="Transfer approved properties to another citizen. Ownership changes only after official approval and blockchain confirmation."
      />

      {message && <AlertBanner tone="success">{message}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={requestTransfer}
          className="h-fit rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-5"
        >
          <h2 className="text-lg font-bold text-slate-900">Request ownership transfer</h2>
          <p className="mt-1 text-xs text-slate-500">
            Both requester and recipient can track status updates below.
          </p>
          <label className="mt-4 block text-sm font-semibold text-slate-800">
            Approved property <span className="text-rose-600">*</span>
            <select
              name="property_id"
              required
              disabled={ownedApproved.length === 0}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm focus:border-emerald-600 focus:outline-none disabled:opacity-60"
            >
              {ownedApproved.map((property) => (
                <option key={property.id} value={property.id}>
                  {property.title}
                </option>
              ))}
              {ownedApproved.length === 0 && (
                <option value="">No approved properties available</option>
              )}
            </select>
          </label>
          <label className="mt-3.5 block text-sm font-semibold text-slate-800">
            Recipient citizen email <span className="text-rose-600">*</span>
            <input
              name="target_owner_email"
              type="email"
              required
              maxLength={320}
              placeholder="buyer@example.com"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={ownedApproved.length === 0}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-900 disabled:opacity-50"
          >
            <ArrowLeftRightIcon size={15} />
            <span>Submit transfer request</span>
          </button>
        </form>

        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">Transfer history</h2>
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:underline"
            >
              <RefreshIcon size={12} />
              <span>Refresh</span>
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {transfers.map((transfer) => (
              <article
                key={transfer.id}
                className="rounded-2xl border border-slate-200/70 bg-slate-50/75 p-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-slate-900">{transfer.property_title}</p>
                  <TransferStatusBadge status={transfer.status} />
                </div>
                <p className="mt-1.5 text-xs text-slate-600">
                  From <strong>{transfer.requester_name}</strong> →{" "}
                  <strong>{transfer.target_owner_name}</strong> ({transfer.target_owner_email})
                </p>
                {transfer.decision_remark && (
                  <p className="mt-2.5 rounded-xl bg-white px-3 py-2 text-xs text-slate-700 ring-1 ring-slate-200/70">
                    <strong>Remark:</strong> {transfer.decision_remark}
                  </p>
                )}
                {transfer.blockchain_transaction_hash && (
                  <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-1.5 ring-1 ring-slate-200/70">
                    <p className="min-w-0 flex-1 truncate font-mono text-xs text-slate-600">
                      Tx: {transfer.blockchain_transaction_hash}
                    </p>
                    <CopyValueButton value={transfer.blockchain_transaction_hash} label="Tx" />
                  </div>
                )}
                {transfer.blockchain_error && (
                  <p className="mt-2 text-xs font-medium text-rose-700">
                    {transfer.blockchain_error}
                  </p>
                )}
              </article>
            ))}
            {transfers.length === 0 && (
              <EmptyState
                icon={<ArrowLeftRightIcon size={20} />}
                title="No ownership-transfer requests yet"
                description="Submitted or incoming ownership transfers for your properties will appear here."
              />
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
      <PageHeader
        eyebrow="Municipal Assessment"
        title="Property Taxes"
        description="Annual tax assessments for properties currently owned by your account."
        actions={
          <div className="rounded-2xl border border-slate-200/90 bg-white px-5 py-3 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Outstanding balance
            </p>
            <p className="mt-0.5 tabular-nums text-2xl font-extrabold text-slate-900">
              {formatCurrencyAmount(unpaidTotal)}
            </p>
          </div>
        }
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <div className="space-y-3">
        {taxes.map((tax) => (
          <article
            key={tax.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-emerald-200"
          >
            <div className="flex items-center gap-3.5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-700/15">
                <CoinsIcon size={18} />
              </span>
              <div>
                <h2 className="font-bold text-slate-900">{tax.property_title}</h2>
                <p className="text-xs text-slate-500">Assessment Year {tax.tax_year}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <p className="tabular-nums text-lg font-extrabold text-slate-900">
                {formatCurrencyAmount(tax.amount)}
              </p>
              <TaxStatusBadge status={tax.payment_status} />
            </div>
          </article>
        ))}
        {taxes.length === 0 && !error && (
          <EmptyState
            icon={<CoinsIcon size={22} />}
            title="No tax assessments assigned"
            description="Property tax records created by government officials for your parcels will appear here."
          />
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
      <PageHeader
        eyebrow="Official Bulletins"
        title="Government Notices"
        description="Public announcements and property-specific notices issued by registry officials."
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <div className="space-y-4">
        {notices.map((notice) => (
          <article
            key={notice.id}
            className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition hover:border-emerald-200"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                  <BellIcon size={15} />
                </span>
                <h2 className="text-lg font-bold text-slate-900">{notice.title}</h2>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200/80">
                {notice.property_title ?? "All Citizens"}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Published {new Date(notice.created_at).toLocaleString()}
            </p>
            <p className="mt-3.5 whitespace-pre-wrap rounded-xl bg-slate-50/75 p-4 text-sm leading-relaxed text-slate-700">
              {notice.body}
            </p>
          </article>
        ))}
        {notices.length === 0 && !error && (
          <EmptyState
            icon={<BellIcon size={22} />}
            title="No government notices available"
            description="Official announcements and property-targeted notifications will show up here."
          />
        )}
      </div>
    </div>
  );
}

export { DocumentList };
