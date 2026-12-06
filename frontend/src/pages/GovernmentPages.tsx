import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { apiFetchJson } from "../api";
import {
  ArrowLeftRightIcon,
  ArrowRightIcon,
  BellIcon,
  CoinsIcon,
  HistoryIcon,
  LandmarkIcon,
  MapPinIcon,
  RefreshIcon,
  SearchIcon,
  ShieldCheckIcon,
  UserCheckIcon,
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
import { DocumentList } from "../Documents";
import { formatCurrencyAmount } from "../preferences";
import { PropertyMap } from "../PropertyMap";
import { Link } from "../router";
import type {
  AuditLog,
  BlockchainHistory,
  BlockchainTransaction,
  BlockchainVerification,
  GovernmentApplication,
  Notice,
  RegisteredPropertyOption,
  Session,
  TaxRecord,
  TransferRequest,
} from "../types";

export function GovernmentDashboardPage({ session }: { session: Session }) {
  const token = session.access_token;
  const [submittedApps, setSubmittedApps] = useState<GovernmentApplication[]>([]);
  const [eligibleChain, setEligibleChain] = useState<GovernmentApplication[]>([]);
  const [transfers, setTransfers] = useState<TransferRequest[]>([]);
  const [taxes, setTaxes] = useState<TaxRecord[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    void Promise.all([
      apiFetchJson<GovernmentApplication[]>(
        "/government/applications?status_filter=submitted",
        token,
      ),
      apiFetchJson<GovernmentApplication[]>("/government/blockchain/eligible-applications", token),
      apiFetchJson<TransferRequest[]>("/government/ownership-transfers", token),
      apiFetchJson<TaxRecord[]>("/government/taxes", token),
      apiFetchJson<Notice[]>("/government/notices", token),
      apiFetchJson<AuditLog[]>("/government/audit-logs", token),
    ])
      .then(([apps, eligible, transferList, taxList, noticeList, logs]) => {
        setSubmittedApps(apps);
        setEligibleChain(eligible);
        setTransfers(transferList);
        setTaxes(taxList);
        setNotices(noticeList);
        setAuditLogs(logs);
      })
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : "Unable to load official dashboard."),
      );
  }, [token]);

  const pendingTransfers = transfers.filter(
    (item) => item.status === "pending" || item.status === "failed",
  ).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Government Official Portal"
        title={`Registry Operations — ${session.user.full_name}`}
        description="Review citizen applications, trigger on-chain registrations, adjudicate transfers, and audit registry actions."
        actions={
          <Link
            to="/government/review"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-900"
          >
            <UserCheckIcon size={15} />
            <span>Open Review Queue</span>
          </Link>
        }
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 animate-fade-up">
        <StatCard
          label="Pending Applications"
          value={submittedApps.length}
          sub="Awaiting official review"
          icon={<UserCheckIcon size={18} />}
          to="/government/review"
          tone={submittedApps.length > 0 ? "amber" : "emerald"}
        />
        <StatCard
          label="Ready for Blockchain"
          value={eligibleChain.length}
          sub="Approved with documents"
          icon={<ShieldCheckIcon size={18} />}
          to="/government/blockchain"
          tone="emerald"
        />
        <StatCard
          label="Transfer Requests"
          value={pendingTransfers}
          sub={`${transfers.length} total requests`}
          icon={<ArrowLeftRightIcon size={18} />}
          to="/government/transfers"
          tone={pendingTransfers > 0 ? "amber" : "slate"}
        />
        <StatCard
          label="Tax Records"
          value={taxes.length}
          sub="Annual property assessments"
          icon={<CoinsIcon size={18} />}
          to="/government/taxes"
          tone="teal"
        />
        <StatCard
          label="Published Notices"
          value={notices.length}
          sub="Citizen & parcel notices"
          icon={<BellIcon size={18} />}
          to="/government/notices"
          tone="slate"
        />
        <StatCard
          label="Audit Trail Events"
          value={auditLogs.length}
          sub="Chronological activity log"
          icon={<HistoryIcon size={18} />}
          to="/government/audit"
          tone="emerald"
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">Next Applications to Review</h2>
            <Link
              to="/government/review"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:underline"
            >
              <span>Open queue</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {submittedApps.slice(0, 4).map((app) => (
              <div
                key={app.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-slate-50/75 p-4 text-sm"
              >
                <div>
                  <p className="font-bold text-slate-900">{app.property_title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Owner: {app.owner_name} · {app.documents.length} document(s)
                  </p>
                </div>
                <ApplicationStatusBadge status={app.status} />
              </div>
            ))}
            {submittedApps.length === 0 && (
              <EmptyState
                icon={<UserCheckIcon size={20} />}
                title="Review queue is clear"
                description="No submitted citizen applications are currently waiting for review."
              />
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">Recent Audit Activity</h2>
            <Link
              to="/government/audit"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:underline"
            >
              <span>View all logs</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {auditLogs.slice(0, 4).map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-slate-50/75 p-3.5 text-xs"
              >
                <div>
                  <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-800 ring-1 ring-emerald-700/15">
                    {log.action}
                  </span>
                  <p className="mt-1.5 text-slate-500">
                    {log.entity_type} · {new Date(log.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
            {auditLogs.length === 0 && (
              <EmptyState
                icon={<HistoryIcon size={20} />}
                title="No audit events yet"
                description="Official approvals, document accesses, and blockchain events are logged here."
              />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export function ReviewApplicationsPage({ token }: { token: string }) {
  const [statusFilter, setStatusFilter] = useState<"submitted" | "approved" | "rejected">(
    "submitted",
  );
  const [applications, setApplications] = useState<GovernmentApplication[]>([]);
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [refreshTick, setRefreshTick] = useState(0);
  const load = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    let active = true;
    void apiFetchJson<GovernmentApplication[]>(
      `/government/applications?status_filter=${statusFilter}`,
      token,
    )
      .then((data) => {
        if (!active) return;
        setApplications(data);
        setError("");
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Unable to load applications.");
      });
    return () => {
      active = false;
    };
  }, [statusFilter, token, refreshTick]);

  async function decide(application: GovernmentApplication, decision: "approved" | "rejected") {
    const remark = (remarks[application.id] ?? "").trim();
    if (remark.length < 3) {
      setError("Enter a review remark of at least 3 characters.");
      return;
    }
    setMessage("");
    setError("");
    try {
      await apiFetchJson(
        `/government/applications/${application.id}/decision`,
        token,
        { method: "POST", body: JSON.stringify({ decision, remark }) },
        "Unable to record decision.",
      );
      setMessage(`"${application.property_title}" was marked ${decision}.`);
      load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to record decision.");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Application Adjudication"
        title="Registration Review Queue"
        description="Inspect property details and decrypted IPFS documents, then approve or reject with remarks."
        actions={
          <div className="flex gap-1.5">
            {(["submitted", "approved", "rejected"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold capitalize transition ${
                  statusFilter === tab
                    ? "bg-emerald-800 text-white shadow-2xs"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        }
      />

      {message && <AlertBanner tone="success">{message}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <div className="space-y-5">
        {applications.map((application) => (
          <article
            key={application.id}
            className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{application.property_title}</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Owner: <strong>{application.owner_name}</strong> ({application.owner_email})
                </p>
              </div>
              <ApplicationStatusBadge status={application.status} />
            </div>

            <dl className="mt-4 grid gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/75 p-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Type
                </dt>
                <dd className="mt-0.5 font-semibold text-slate-900">{application.property_type}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Area
                </dt>
                <dd className="mt-0.5 tabular-nums font-semibold text-slate-900">
                  {application.area_sq_meters} m²
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Address
                </dt>
                <dd className="mt-0.5 font-semibold text-slate-900">{application.address}</dd>
              </div>
            </dl>

            <div className="mt-4 rounded-2xl border border-slate-200/70 bg-slate-50/60 p-4 text-sm">
              <p className="font-bold text-slate-900">
                Supporting documents ({application.documents.length})
              </p>
              <DocumentList documents={application.documents} token={token} />
            </div>

            {application.status === "submitted" ? (
              <div className="mt-5 border-t border-slate-100 pt-5">
                <label className="block text-sm font-semibold text-slate-800">
                  Decision remark <span className="text-rose-600">*</span>
                  <textarea
                    value={remarks[application.id] ?? ""}
                    onChange={(event) =>
                      setRemarks((prev) => ({ ...prev, [application.id]: event.target.value }))
                    }
                    minLength={3}
                    maxLength={2000}
                    rows={3}
                    placeholder="Enter verification notes (3–2,000 characters)..."
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </label>
                <div className="mt-3.5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => void decide(application, "approved")}
                    className="rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-900"
                  >
                    Approve Application
                  </button>
                  <button
                    type="button"
                    onClick={() => void decide(application, "rejected")}
                    className="rounded-xl bg-rose-700 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-rose-800"
                  >
                    Reject Application
                  </button>
                </div>
              </div>
            ) : (
              application.decision_remark && (
                <p className="mt-4 rounded-xl border border-slate-200/70 bg-slate-50 p-3.5 text-xs text-slate-700">
                  <strong>Recorded decision remark:</strong> {application.decision_remark}
                </p>
              )
            )}
          </article>
        ))}

        {applications.length === 0 && (
          <EmptyState
            icon={<UserCheckIcon size={22} />}
            title={`No ${statusFilter} applications found`}
            description="Switch tabs above to inspect approved or rejected applications."
          />
        )}
      </div>
    </div>
  );
}

export function GovernmentBlockchainPage({ token }: { token: string }) {
  const [eligible, setEligible] = useState<GovernmentApplication[]>([]);
  const [registered, setRegistered] = useState<RegisteredPropertyOption[]>([]);
  const [transactions, setTransactions] = useState<BlockchainTransaction[]>([]);
  const [propertyId, setPropertyId] = useState("");
  const [inspection, setInspection] = useState<{
    verification: BlockchainVerification;
    history: BlockchainHistory;
  } | null>(null);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [refreshTick, setRefreshTick] = useState(0);
  const load = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      apiFetchJson<GovernmentApplication[]>("/government/blockchain/eligible-applications", token),
      apiFetchJson<BlockchainTransaction[]>("/government/blockchain/transactions", token),
      apiFetchJson<RegisteredPropertyOption[]>(
        "/government/blockchain/registered-properties",
        token,
      ),
    ])
      .then(([eligibleData, txData, registeredData]) => {
        if (!active) return;
        setEligible(eligibleData);
        setTransactions(txData);
        setRegistered(registeredData);
        setPropertyId((current) =>
          current && registeredData.some((item) => item.id === current)
            ? current
            : registeredData[0]?.id ?? "",
        );
        setError("");
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Unable to load blockchain records.");
      });
    return () => {
      active = false;
    };
  }, [token, refreshTick]);

  async function submitTransaction(path: string, label: string) {
    setBusy(path);
    setMessage("");
    setError("");
    try {
      const tx = await apiFetchJson<BlockchainTransaction>(
        path,
        token,
        { method: "POST" },
        `${label} could not be started.`,
      );
      setMessage(
        `${label} ${tx.status}${tx.transaction_hash ? ` (${tx.transaction_hash})` : ""}.`,
      );
      load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : `${label} could not be started.`);
    } finally {
      setBusy("");
    }
  }

  async function inspectPropertyOnChain() {
    if (!propertyId) return;
    setError("");
    try {
      const [verification, history] = await Promise.all([
        apiFetchJson<BlockchainVerification>(
          `/properties/${propertyId}/blockchain-verification`,
          token,
        ),
        apiFetchJson<BlockchainHistory>(
          `/government/blockchain/properties/${propertyId}/history`,
          token,
        ),
      ]);
      setInspection({ verification, history });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to inspect on-chain state.");
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Smart Contract Registry"
        title="Blockchain Console"
        description="Anchor approved properties on PropertyRegistry.sol, inspect opaque ownership history, and audit mined receipts."
        actions={
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50"
          >
            <RefreshIcon size={13} />
            <span>Refresh records</span>
          </button>
        }
      />

      {message && <AlertBanner tone="success">{message}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <section className="mb-6 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
          <LandmarkIcon size={18} className="text-emerald-700" />
          <h2 className="text-lg font-bold text-slate-900">
            Approved applications awaiting registration ({eligible.length})
          </h2>
        </div>
        <div className="mt-4 space-y-3">
          {eligible.map((application) => (
            <article
              key={application.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/75 p-4"
            >
              <div>
                <p className="font-bold text-slate-900">{application.property_title}</p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Owner: {application.owner_name} · {application.documents.length} encrypted
                  document(s)
                </p>
              </div>
              <button
                type="button"
                disabled={busy !== ""}
                onClick={() =>
                  void submitTransaction(
                    `/government/blockchain/applications/${application.id}/register`,
                    "Registration",
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-900 disabled:opacity-50"
              >
                <ShieldCheckIcon size={14} />
                <span>
                  {busy.endsWith(`/applications/${application.id}/register`)
                    ? "Submitting..."
                    : "Register on chain"}
                </span>
              </button>
            </article>
          ))}
          {eligible.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-500">
              No approved applications with supporting documents are waiting for registration.
            </p>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">Registered Property Inspection</h2>
          <p className="mt-1 text-xs text-slate-500">
            Verify on-chain document manifest commitment, inspect opaque ownership history, or sync
            document hash updates.
          </p>
          <label className="mt-4 block text-sm font-semibold text-slate-800">
            Registered property
            <select
              value={propertyId}
              onChange={(event) => {
                setPropertyId(event.target.value);
                setInspection(null);
              }}
              disabled={registered.length === 0}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm focus:border-emerald-600 focus:outline-none disabled:opacity-60"
            >
              {registered.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} · {item.current_owner_name}
                </option>
              ))}
              {registered.length === 0 && <option value="">No registered properties yet</option>}
            </select>
          </label>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={!propertyId}
              onClick={() => void inspectPropertyOnChain()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-900 disabled:opacity-50"
            >
              <ShieldCheckIcon size={14} />
              <span>Verify &amp; Inspect History</span>
            </button>
            <button
              type="button"
              disabled={busy !== "" || !propertyId}
              onClick={() =>
                void submitTransaction(
                  `/government/blockchain/properties/${propertyId}/document-hash`,
                  "Document hash update",
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshIcon size={13} />
              <span>Sync document hash</span>
            </button>
          </div>

          {inspection && (
            <div className="mt-5 space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4 text-xs">
              <div className="flex flex-wrap gap-4">
                <p>
                  <strong>Registered on chain:</strong>{" "}
                  {inspection.verification.registered ? "Yes" : "No"}
                </p>
                <p>
                  <strong>Integrity verified:</strong>{" "}
                  <span
                    className={
                      inspection.verification.integrity_verified
                        ? "font-bold text-emerald-700"
                        : "font-bold text-rose-700"
                    }
                  >
                    {inspection.verification.integrity_verified ? "Verified" : "Mismatch"}
                  </span>
                </p>
              </div>
              {inspection.verification.document_hash && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200/70">
                  <p className="min-w-0 flex-1 truncate font-mono text-slate-600">
                    On-chain hash: {inspection.verification.document_hash}
                  </p>
                  <CopyValueButton value={inspection.verification.document_hash} label="Hash" />
                </div>
              )}
              <div>
                <p className="font-bold text-slate-800">
                  Opaque owner references ({inspection.history.owner_references.length}):
                </p>
                <ul className="mt-2 space-y-1.5 font-mono text-[11px] text-slate-600">
                  {inspection.history.owner_references.map((ref, idx) => (
                    <li
                      key={`${ref}-${idx}`}
                      className="flex items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 ring-1 ring-slate-200/70"
                    >
                      <span className="font-bold text-emerald-700">#{idx + 1}</span>
                      <span className="min-w-0 flex-1 break-all">{ref}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">Transaction History</h2>
          <div className="mt-4 max-h-[26rem] space-y-3 overflow-y-auto pr-1">
            {transactions.map((tx) => (
              <article
                key={tx.id}
                className="rounded-2xl border border-slate-200/70 bg-slate-50/75 p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">{tx.property_title}</p>
                  <BlockchainStatusBadge status={tx.status} />
                </div>
                <p className="mt-1 capitalize text-slate-600">
                  {tx.transaction_type.replace(/_/g, " ")}
                  {tx.previous_owner_name ? ` · From ${tx.previous_owner_name}` : ""}
                  {tx.target_owner_name ? ` → ${tx.target_owner_name}` : ""}
                </p>
                {tx.transaction_hash && (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 ring-1 ring-slate-200/70">
                    <p className="min-w-0 flex-1 truncate font-mono text-slate-600">
                      Tx: {tx.transaction_hash}
                    </p>
                    <CopyValueButton value={tx.transaction_hash} label="Tx" />
                  </div>
                )}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-slate-500">
                  <span>{tx.block_number !== null ? `Block #${tx.block_number}` : "Unmined"}</span>
                  <span>{new Date(tx.created_at).toLocaleString()}</span>
                </div>
                {tx.error_message && (
                  <p className="mt-2 font-medium text-rose-700">{tx.error_message}</p>
                )}
              </article>
            ))}
            {transactions.length === 0 && (
              <EmptyState
                icon={<ShieldCheckIcon size={20} />}
                title="No blockchain transactions recorded"
                description="Register an approved property above to anchor its first commitment on-chain."
              />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export function GovernmentMapPage({ token }: { token: string }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Spatial Inventory"
        title="Property Inventory Map"
        description="Inspect all registered and draft parcel boundaries across the jurisdiction."
      />
      <PropertyMap token={token} role="government" />
    </div>
  );
}

export function GovernmentTransfersPage({ token }: { token: string }) {
  const [transfers, setTransfers] = useState<TransferRequest[]>([]);
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [refreshTick, setRefreshTick] = useState(0);
  const load = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    let active = true;
    void apiFetchJson<TransferRequest[]>("/government/ownership-transfers", token)
      .then((data) => {
        if (!active) return;
        setTransfers(data);
        setError("");
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Unable to load transfer requests.");
      });
    return () => {
      active = false;
    };
  }, [token, refreshTick]);

  async function decide(request: TransferRequest, decision: "approved" | "rejected") {
    const remark = (remarks[request.id] ?? request.decision_remark ?? "").trim();
    if (remark.length < 3) {
      setError("Enter a review remark of at least 3 characters.");
      return;
    }
    setMessage("");
    setError("");
    try {
      await apiFetchJson(
        `/government/ownership-transfers/${request.id}/decision`,
        token,
        { method: "POST", body: JSON.stringify({ decision, remark }) },
        "Unable to process transfer decision.",
      );
      setMessage(`Transfer request for "${request.property_title}" updated.`);
      load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to process transfer decision.");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Conveyance Control"
        title="Ownership Transfers"
        description="Blockchain-backed ownership updates in PostgreSQL only after a confirmed receipt."
        actions={
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50"
          >
            <RefreshIcon size={13} />
            <span>Refresh</span>
          </button>
        }
      />

      {message && <AlertBanner tone="success">{message}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <div className="space-y-4">
        {transfers.map((request) => {
          const canApprove =
            request.status === "pending" ||
            request.status === "failed" ||
            request.status === "approved";
          return (
            <article
              key={request.id}
              className="rounded-2xl border border-slate-200/90 bg-white p-6 text-sm shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">{request.property_title}</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <TransferStatusBadge status={request.status} />
                  {request.blockchain_transaction_status && (
                    <BlockchainStatusBadge status={request.blockchain_transaction_status} />
                  )}
                </div>
              </div>
              <p className="mt-1.5 text-slate-600">
                <strong>{request.requester_name}</strong> →{" "}
                <strong>{request.target_owner_name}</strong> ({request.target_owner_email})
              </p>
              {request.blockchain_transaction_hash && (
                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200/70">
                  <p className="min-w-0 flex-1 truncate font-mono text-xs text-slate-600">
                    Tx: {request.blockchain_transaction_hash}
                  </p>
                  <CopyValueButton value={request.blockchain_transaction_hash} label="Tx" />
                </div>
              )}
              {request.blockchain_error && (
                <p className="mt-2.5 text-xs font-medium text-rose-700">
                  {request.blockchain_error}
                </p>
              )}
              {canApprove ? (
                <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                  <input
                    value={remarks[request.id] ?? request.decision_remark ?? ""}
                    onChange={(event) =>
                      setRemarks((prev) => ({ ...prev, [request.id]: event.target.value }))
                    }
                    placeholder="Official remark (3+ characters)..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => void decide(request, "approved")}
                      className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-900"
                    >
                      {request.status === "pending"
                        ? "Approve Transfer"
                        : "Retry / Confirm Transfer"}
                    </button>
                    {request.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => void decide(request, "rejected")}
                        className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-800"
                      >
                        Reject Transfer
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                request.decision_remark && (
                  <p className="mt-3.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                    <strong>Remark:</strong> {request.decision_remark}
                  </p>
                )
              )}
            </article>
          );
        })}
        {transfers.length === 0 && (
          <EmptyState
            icon={<ArrowLeftRightIcon size={22} />}
            title="No transfer requests found"
            description="Citizen ownership-transfer applications will appear here for adjudication."
          />
        )}
      </div>
    </div>
  );
}

export function GovernmentTaxesPage({ token }: { token: string }) {
  const [properties, setProperties] = useState<{ id: string; title: string }[]>([]);
  const [taxes, setTaxes] = useState<TaxRecord[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const currentYear = new Date().getFullYear();

  const [refreshTick, setRefreshTick] = useState(0);
  const load = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      apiFetchJson<GovernmentApplication[]>(
        "/government/applications?status_filter=approved",
        token,
      ),
      apiFetchJson<TaxRecord[]>("/government/taxes", token),
    ])
      .then(([apps, taxList]) => {
        if (!active) return;
        setProperties(apps.map((item) => ({ id: item.property_id, title: item.property_title })));
        setTaxes(taxList);
        setError("");
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Unable to load tax records.");
      });
    return () => {
      active = false;
    };
  }, [token, refreshTick]);

  async function addTax(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      await apiFetchJson(
        "/government/taxes",
        token,
        {
          method: "POST",
          body: JSON.stringify({
            property_id: String(form.get("property_id")),
            tax_year: Number(form.get("tax_year")),
            amount: Number(form.get("amount")),
            payment_status: "unpaid",
          }),
        },
        "Unable to create tax record.",
      );
      formElement.reset();
      setMessage("Property tax record created.");
      load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to create tax record.");
    }
  }

  async function updateStatus(taxId: string, paymentStatus: TaxRecord["payment_status"]) {
    setMessage("");
    setError("");
    try {
      await apiFetchJson(
        `/government/taxes/${taxId}`,
        token,
        { method: "PATCH", body: JSON.stringify({ payment_status: paymentStatus }) },
        "Unable to update tax status.",
      );
      setMessage("Tax payment status updated.");
      load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update tax status.");
    }
  }

  const paidCount = taxes.filter((t) => t.payment_status === "paid").length;
  const pendingCount = taxes.filter((t) => t.payment_status !== "paid").length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Revenue Administration"
        title="Property Tax Management"
        description="Issue annual tax assessments for approved properties and maintain payment status."
        actions={
          <div className="flex gap-3 text-xs font-semibold">
            <span className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-700">
              Paid: <strong className="tabular-nums text-emerald-700">{paidCount}</strong>
            </span>
            <span className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-700">
              Unpaid/Overdue: <strong className="tabular-nums text-amber-700">{pendingCount}</strong>
            </span>
          </div>
        }
      />

      {message && <AlertBanner tone="success">{message}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={addTax}
          className="h-fit rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-5"
        >
          <h2 className="text-lg font-bold text-slate-900">Add property tax record</h2>
          <label className="mt-4 block text-sm font-semibold text-slate-800">
            Approved property <span className="text-rose-600">*</span>
            <select
              name="property_id"
              required
              disabled={properties.length === 0}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm focus:border-emerald-600 focus:outline-none disabled:opacity-60"
            >
              {properties.map((property) => (
                <option key={property.id} value={property.id}>
                  {property.title}
                </option>
              ))}
              {properties.length === 0 && <option value="">No approved properties</option>}
            </select>
          </label>
          <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-800">
              Tax year <span className="text-rose-600">*</span>
              <input
                name="tax_year"
                type="number"
                min="2000"
                max="2100"
                defaultValue={currentYear}
                required
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </label>
            <label className="text-sm font-semibold text-slate-800">
              Amount <span className="text-rose-600">*</span>
              <input
                name="amount"
                type="number"
                min="0.01"
                step="0.01"
                required
                placeholder="1500"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={properties.length === 0}
            className="mt-5 w-full rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-900 disabled:opacity-50"
          >
            Save tax record
          </button>
        </form>

        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-7">
          <h2 className="text-lg font-bold text-slate-900">All tax records</h2>
          <div className="mt-4 space-y-3">
            {taxes.map((tax) => (
              <div
                key={tax.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/75 p-4 text-sm"
              >
                <div>
                  <p className="font-bold text-slate-900">{tax.property_title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Year {tax.tax_year} ·{" "}
                    <span className="tabular-nums font-semibold text-slate-700">
                      {formatCurrencyAmount(tax.amount)}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <TaxStatusBadge status={tax.payment_status} />
                  <select
                    aria-label={`Payment status for ${tax.property_title} ${tax.tax_year}`}
                    value={tax.payment_status}
                    onChange={(event) =>
                      void updateStatus(tax.id, event.target.value as TaxRecord["payment_status"])
                    }
                    className="rounded-xl border border-slate-300 bg-white p-2 text-xs font-semibold focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="unpaid">Unpaid</option>
                    <option value="paid">Paid</option>
                    <option value="overdue">Overdue</option>
                  </select>
                </div>
              </div>
            ))}
            {taxes.length === 0 && (
              <EmptyState
                icon={<CoinsIcon size={20} />}
                title="No tax records created yet"
                description="Use the form on the left to add an annual assessment for an approved property."
              />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export function GovernmentNoticesPage({ token }: { token: string }) {
  const [properties, setProperties] = useState<{ id: string; title: string }[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [refreshTick, setRefreshTick] = useState(0);
  const load = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      apiFetchJson<GovernmentApplication[]>(
        "/government/applications?status_filter=approved",
        token,
      ),
      apiFetchJson<Notice[]>("/government/notices", token),
    ])
      .then(([apps, noticeList]) => {
        if (!active) return;
        setProperties(apps.map((item) => ({ id: item.property_id, title: item.property_title })));
        setNotices(noticeList);
        setError("");
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Unable to load notices.");
      });
    return () => {
      active = false;
    };
  }, [token, refreshTick]);

  async function publishNotice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const propertyId = String(form.get("property_id") ?? "");
    try {
      await apiFetchJson(
        "/government/notices",
        token,
        {
          method: "POST",
          body: JSON.stringify({
            property_id: propertyId || null,
            title: String(form.get("title")),
            body: String(form.get("body")),
          }),
        },
        "Unable to publish notice.",
      );
      formElement.reset();
      setMessage("Notice published.");
      load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to publish notice.");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Public Communications"
        title="Government Notices"
        description="Publish global citizen announcements or parcel-targeted official notices."
      />

      {message && <AlertBanner tone="success">{message}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={publishNotice}
          className="h-fit rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-5"
        >
          <h2 className="text-lg font-bold text-slate-900">Publish notice</h2>
          <label className="mt-4 block text-sm font-semibold text-slate-800">
            Audience
            <select
              name="property_id"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            >
              <option value="">All citizens (global)</option>
              {properties.map((property) => (
                <option key={property.id} value={property.id}>
                  {property.title}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-3.5 block text-sm font-semibold text-slate-800">
            Title <span className="text-rose-600">*</span>
            <input
              name="title"
              minLength={3}
              maxLength={160}
              required
              placeholder="Registry schedule or parcel notice"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </label>
          <label className="mt-3.5 block text-sm font-semibold text-slate-800">
            Notice content <span className="text-rose-600">*</span>
            <textarea
              name="body"
              minLength={10}
              maxLength={5000}
              rows={4}
              required
              placeholder="Write the official notice message..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </label>
          <button
            type="submit"
            className="mt-5 w-full rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-900"
          >
            Publish notice
          </button>
        </form>

        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-7">
          <h2 className="text-lg font-bold text-slate-900">Published notices</h2>
          <div className="mt-4 space-y-3">
            {notices.map((notice) => (
              <article
                key={notice.id}
                className="rounded-2xl border border-slate-200/70 bg-slate-50/75 p-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-slate-900">{notice.title}</p>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
                    {notice.property_title ?? "All citizens"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {new Date(notice.created_at).toLocaleString()}
                </p>
                <p className="mt-2.5 whitespace-pre-wrap text-slate-700">{notice.body}</p>
              </article>
            ))}
            {notices.length === 0 && (
              <EmptyState
                icon={<BellIcon size={20} />}
                title="No notices published yet"
                description="Publish a global or parcel-targeted notice using the form on the left."
              />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export function AuditLogsPage({ token }: { token: string }) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void apiFetchJson<AuditLog[]>("/government/audit-logs", token)
      .then(setLogs)
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : "Unable to load audit logs."),
      );
  }, [token]);

  const filtered = logs.filter(
    (log) =>
      !query.trim() ||
      log.action.toLowerCase().includes(query.toLowerCase()) ||
      log.entity_type.toLowerCase().includes(query.toLowerCase()),
  );

  function actionStyle(action: string): string {
    if (action.includes("rejected") || action.includes("failed")) {
      return "bg-rose-50 text-rose-800 ring-rose-300/70";
    }
    if (action.includes("approved") || action.includes("confirmed") || action.includes("completed")) {
      return "bg-emerald-50 text-emerald-800 ring-emerald-300/70";
    }
    return "bg-slate-100 text-slate-800 ring-slate-300/70";
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Compliance & Traceability"
        title="Audit Logs"
        description="Chronological log of official decisions, document uploads/accesses, transfers, and blockchain transactions."
        actions={
          <div className="relative min-w-64">
            <SearchIcon
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter by action or entity..."
              aria-label="Filter audit logs"
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3.5 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>
        }
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <div className="space-y-3">
        {filtered.map((log) => (
          <article
            key={log.id}
            className="rounded-2xl border border-slate-200/90 bg-white p-5 text-sm shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ring-inset ${actionStyle(log.action)}`}
              >
                {log.action}
              </span>
              <span className="text-xs text-slate-500">
                {new Date(log.created_at).toLocaleString()}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span>
                Entity: <strong className="text-slate-900">{log.entity_type}</strong>
              </span>
              <span className="text-slate-300">·</span>
              <code className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700">
                {log.entity_id}
              </code>
              <CopyValueButton value={log.entity_id} label="ID" />
            </div>

            {Object.keys(log.details).length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.entries(log.details).map(([key, value]) => (
                  <span
                    key={key}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-1.5 text-xs"
                  >
                    <span className="font-semibold text-slate-500">{key}:</span>
                    <span className="font-mono text-slate-800">{value}</span>
                  </span>
                ))}
              </div>
            )}
          </article>
        ))}
        {filtered.length === 0 && !error && (
          <EmptyState
            icon={<MapPinIcon size={22} />}
            title="No audit logs match this filter"
            description="Clear the filter input or record new application/blockchain activity."
          />
        )}
      </div>
    </div>
  );
}
