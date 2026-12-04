import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { apiFetchJson } from "../api";
import { ApplicationStatusBadge, BlockchainStatusBadge } from "../components/StatusBadge";
import { DocumentList } from "../Documents";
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
      apiFetchJson<GovernmentApplication[]>("/government/applications?status_filter=submitted", token),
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
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
          Government Official Portal
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
          Registry Operations — {session.user.full_name}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Review citizen applications, trigger on-chain registrations, adjudicate transfers, and audit registry actions.
        </p>
      </div>

      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { label: "Pending Applications", value: submittedApps.length, sub: "Awaiting official review", to: "/government/review" },
          { label: "Ready for Blockchain", value: eligibleChain.length, sub: "Approved with documents", to: "/government/blockchain" },
          { label: "Transfer Requests", value: pendingTransfers, sub: `${transfers.length} total requests`, to: "/government/transfers" },
          { label: "Tax Records", value: taxes.length, sub: "Annual property assessments", to: "/government/taxes" },
          { label: "Published Notices", value: notices.length, sub: "Citizen & parcel notices", to: "/government/notices" },
          { label: "Audit Trail Events", value: auditLogs.length, sub: "Immutable activity log", to: "/government/audit" },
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

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Next Applications to Review</h2>
            <Link to="/government/review" className="text-xs font-bold text-emerald-700 underline">
              Open queue
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {submittedApps.slice(0, 4).map((app) => (
              <div key={app.id} className="rounded-xl bg-slate-50 p-4 text-sm">
                <p className="font-bold text-slate-900">{app.property_title}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Owner: {app.owner_name} · {app.documents.length} document(s)
                </p>
              </div>
            ))}
            {submittedApps.length === 0 && (
              <p className="text-sm text-slate-500">No submitted applications waiting.</p>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Recent Audit Activity</h2>
            <Link to="/government/audit" className="text-xs font-bold text-emerald-700 underline">
              View all logs
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {auditLogs.slice(0, 4).map((log) => (
              <div key={log.id} className="rounded-xl bg-slate-50 p-3.5 text-xs">
                <p className="font-bold text-slate-900">{log.action}</p>
                <p className="mt-0.5 text-slate-500">
                  {log.entity_type} · {new Date(log.created_at).toLocaleString()}
                </p>
              </div>
            ))}
            {auditLogs.length === 0 && (
              <p className="text-sm text-slate-500">No audit events recorded yet.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export function ReviewApplicationsPage({ token }: { token: string }) {
  const [statusFilter, setStatusFilter] = useState<"submitted" | "approved" | "rejected">("submitted");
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
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to record decision.");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Application Adjudication
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">Registration Review Queue</h1>
          <p className="mt-1 text-sm text-slate-600">
            Inspect property details and decrypted IPFS documents, then approve or reject with remarks.
          </p>
        </div>
        <div className="flex gap-2">
          {(["submitted", "approved", "rejected"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold capitalize transition ${
                statusFilter === tab
                  ? "bg-emerald-700 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tab}
            </button>
          ))}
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

      <div className="mt-6 space-y-5">
        {applications.map((application) => (
          <article
            key={application.id}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{application.property_title}</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Owner: {application.owner_name} ({application.owner_email})
                </p>
              </div>
              <ApplicationStatusBadge status={application.status} />
            </div>

            <dl className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs font-semibold text-slate-500">Type</dt>
                <dd className="font-semibold text-slate-900">{application.property_type}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500">Area</dt>
                <dd className="font-semibold text-slate-900">{application.area_sq_meters} m²</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500">Address</dt>
                <dd className="font-semibold text-slate-900">{application.address}</dd>
              </div>
            </dl>

            <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm">
              <p className="font-bold text-slate-900">Supporting documents</p>
              <DocumentList documents={application.documents} token={token} />
            </div>

            {application.status === "submitted" ? (
              <div className="mt-4 border-t border-slate-100 pt-4">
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
                    placeholder="Enter verification notes (3-2,000 characters)..."
                    className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-sm"
                  />
                </label>
                <div className="mt-3 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => void decide(application, "approved")}
                    className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
                  >
                    Approve Application
                  </button>
                  <button
                    type="button"
                    onClick={() => void decide(application, "rejected")}
                    className="rounded-xl bg-rose-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-800"
                  >
                    Reject Application
                  </button>
                </div>
              </div>
            ) : (
              application.decision_remark && (
                <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                  <strong>Recorded decision remark:</strong> {application.decision_remark}
                </p>
              )
            )}
          </article>
        ))}

        {applications.length === 0 && (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            No {statusFilter} applications found.
          </p>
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
      apiFetchJson<RegisteredPropertyOption[]>("/government/blockchain/registered-properties", token),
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
      await load();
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
        apiFetchJson<BlockchainVerification>(`/properties/${propertyId}/blockchain-verification`, token),
        apiFetchJson<BlockchainHistory>(`/government/blockchain/properties/${propertyId}/history`, token),
      ]);
      setInspection({ verification, history });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to inspect on-chain state.");
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Smart Contract Registry
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">Blockchain Console</h1>
          <p className="mt-1 text-sm text-slate-600">
            Anchor approved properties on-chain, inspect smart-contract history, and audit receipts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700"
        >
          Refresh records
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

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-xl font-bold text-slate-900">
          Approved applications awaiting registration ({eligible.length})
        </h2>
        <div className="mt-4 space-y-3">
          {eligible.map((application) => (
            <article
              key={application.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4"
            >
              <div>
                <p className="font-bold text-slate-900">{application.property_title}</p>
                <p className="text-xs text-slate-600">
                  Owner: {application.owner_name} · {application.documents.length} document(s)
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
                className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {busy.endsWith(`/applications/${application.id}/register`)
                  ? "Submitting..."
                  : "Register on chain"}
              </button>
            </article>
          ))}
          {eligible.length === 0 && (
            <p className="text-sm text-slate-500">
              No approved applications with supporting documents are waiting for registration.
            </p>
          )}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-xl font-bold text-slate-900">Registered Property Inspection</h2>
          <p className="mt-1 text-xs text-slate-500">
            Verify on-chain document manifest commitment, inspect opaque ownership history, or sync document hash updates.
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
              className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
            >
              {registered.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} · {item.current_owner_name}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={!propertyId}
              onClick={() => void inspectPropertyOnChain()}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              Verify & Inspect History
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
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 disabled:opacity-50"
            >
              Sync document hash
            </button>
          </div>
          {inspection && (
            <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 text-xs">
              <p>
                <strong>Registered on chain:</strong> {inspection.verification.registered ? "Yes" : "No"}
              </p>
              <p>
                <strong>Integrity verified:</strong>{" "}
                {inspection.verification.integrity_verified ? "Verified" : "Mismatch"}
              </p>
              {inspection.verification.document_hash && (
                <p className="break-all font-mono text-slate-600">
                  On-chain hash: {inspection.verification.document_hash}
                </p>
              )}
              <div>
                <p className="font-semibold text-slate-800">
                  Opaque owner references ({inspection.history.owner_references.length}):
                </p>
                <ul className="mt-1 space-y-1 font-mono text-[11px] text-slate-600">
                  {inspection.history.owner_references.map((ref, idx) => (
                    <li key={`${ref}-${idx}`} className="break-all">
                      #{idx + 1}: {ref}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-xl font-bold text-slate-900">Transaction History</h2>
          <div className="mt-4 max-h-96 space-y-3 overflow-y-auto">
            {transactions.map((tx) => (
              <article key={tx.id} className="rounded-xl bg-slate-50 p-4 text-xs">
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
                  <p className="mt-1.5 break-all font-mono text-slate-500">Tx: {tx.transaction_hash}</p>
                )}
                {tx.block_number !== null && (
                  <p className="mt-1 text-slate-500">Block #{tx.block_number}</p>
                )}
                {tx.error_message && <p className="mt-1.5 text-rose-700">{tx.error_message}</p>}
                <p className="mt-1 text-slate-400">{new Date(tx.created_at).toLocaleString()}</p>
              </article>
            ))}
            {transactions.length === 0 && (
              <p className="text-sm text-slate-500">No blockchain transactions recorded yet.</p>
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
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
          Spatial Inventory
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">Property Inventory Map</h1>
        <p className="mt-1 text-sm text-slate-600">
          Inspect all registered and draft parcel boundaries across the jurisdiction.
        </p>
      </div>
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
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to process transfer decision.");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Conveyance Control
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">Ownership Transfers</h1>
          <p className="mt-1 text-sm text-slate-600">
            Blockchain-backed ownership updates in PostgreSQL only after a confirmed receipt.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700"
        >
          Refresh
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

      <div className="mt-6 space-y-4">
        {transfers.map((request) => {
          const canApprove =
            request.status === "pending" ||
            request.status === "failed" ||
            request.status === "approved";
          return (
            <article
              key={request.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">{request.property_title}</h2>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold capitalize">
                  {request.status}
                  {request.blockchain_transaction_status
                    ? ` · chain ${request.blockchain_transaction_status}`
                    : ""}
                </span>
              </div>
              <p className="mt-1 text-slate-600">
                {request.requester_name} → {request.target_owner_name} ({request.target_owner_email})
              </p>
              {request.blockchain_transaction_hash && (
                <p className="mt-2 break-all font-mono text-xs text-slate-500">
                  Tx: {request.blockchain_transaction_hash}
                </p>
              )}
              {request.blockchain_error && (
                <p className="mt-2 text-xs text-rose-700">{request.blockchain_error}</p>
              )}
              {canApprove ? (
                <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                  <input
                    value={remarks[request.id] ?? request.decision_remark ?? ""}
                    onChange={(event) =>
                      setRemarks((prev) => ({ ...prev, [request.id]: event.target.value }))
                    }
                    placeholder="Official remark (3+ characters)..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void decide(request, "approved")}
                      className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white"
                    >
                      {request.status === "pending" ? "Approve Transfer" : "Retry / Confirm Transfer"}
                    </button>
                    {request.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => void decide(request, "rejected")}
                        className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-bold text-white"
                      >
                        Reject Transfer
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                request.decision_remark && (
                  <p className="mt-3 text-xs text-slate-600">
                    <strong>Remark:</strong> {request.decision_remark}
                  </p>
                )
              )}
            </article>
          );
        })}
        {transfers.length === 0 && (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            No transfer requests found.
          </p>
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
      apiFetchJson<GovernmentApplication[]>("/government/applications?status_filter=approved", token),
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
      await load();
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
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update tax status.");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
          Revenue Administration
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">Property Tax Management</h1>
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
          onSubmit={addTax}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5"
        >
          <h2 className="text-lg font-bold text-slate-900">Add property tax record</h2>
          <label className="mt-4 block text-sm font-semibold text-slate-800">
            Approved property <span className="text-rose-600">*</span>
            <select
              name="property_id"
              required
              disabled={properties.length === 0}
              className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
            >
              {properties.map((property) => (
                <option key={property.id} value={property.id}>
                  {property.title}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-800">
              Tax year <span className="text-rose-600">*</span>
              <input
                name="tax_year"
                type="number"
                min="2000"
                max="2100"
                defaultValue={currentYear}
                required
                className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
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
                className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={properties.length === 0}
            className="mt-4 w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            Save tax record
          </button>
        </form>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <h2 className="text-lg font-bold text-slate-900">All tax records</h2>
          <div className="mt-4 space-y-3">
            {taxes.map((tax) => (
              <div
                key={tax.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4 text-sm"
              >
                <div>
                  <p className="font-bold text-slate-900">{tax.property_title}</p>
                  <p className="text-xs text-slate-500">
                    Year {tax.tax_year} · ₹{tax.amount.toLocaleString("en-IN")}
                  </p>
                </div>
                <select
                  aria-label={`Payment status for ${tax.property_title} ${tax.tax_year}`}
                  value={tax.payment_status}
                  onChange={(event) =>
                    void updateStatus(tax.id, event.target.value as TaxRecord["payment_status"])
                  }
                  className="rounded-xl border border-slate-300 bg-white p-2 text-xs font-semibold"
                >
                  <option value="unpaid">Unpaid</option>
                  <option value="paid">Paid</option>
                  <option value="overdue">Overdue</option>
                </select>
              </div>
            ))}
            {taxes.length === 0 && (
              <p className="text-sm text-slate-500">No tax records created yet.</p>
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
      apiFetchJson<GovernmentApplication[]>("/government/applications?status_filter=approved", token),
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
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to publish notice.");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
          Public Communications
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">Government Notices</h1>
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
          onSubmit={publishNotice}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5"
        >
          <h2 className="text-lg font-bold text-slate-900">Publish notice</h2>
          <label className="mt-4 block text-sm font-semibold text-slate-800">
            Audience
            <select
              name="property_id"
              className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
            >
              <option value="">All citizens (global)</option>
              {properties.map((property) => (
                <option key={property.id} value={property.id}>
                  {property.title}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-3 block text-sm font-semibold text-slate-800">
            Title <span className="text-rose-600">*</span>
            <input
              name="title"
              minLength={3}
              maxLength={160}
              required
              className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <label className="mt-3 block text-sm font-semibold text-slate-800">
            Notice content <span className="text-rose-600">*</span>
            <textarea
              name="body"
              minLength={10}
              maxLength={5000}
              rows={4}
              required
              className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
            />
          </label>
          <button
            type="submit"
            className="mt-4 w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white"
          >
            Publish notice
          </button>
        </form>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <h2 className="text-lg font-bold text-slate-900">Published notices</h2>
          <div className="mt-4 space-y-3">
            {notices.map((notice) => (
              <article key={notice.id} className="rounded-xl bg-slate-50 p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-slate-900">{notice.title}</p>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    {notice.property_title ?? "All citizens"}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-slate-700">{notice.body}</p>
              </article>
            ))}
            {notices.length === 0 && (
              <p className="text-sm text-slate-500">No notices published yet.</p>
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

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Compliance & Traceability
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">Audit Logs</h1>
          <p className="mt-1 text-sm text-slate-600">
            Chronological log of official decisions, document uploads/accesses, transfers, and blockchain transactions.
          </p>
        </div>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter by action or entity..."
          aria-label="Filter audit logs"
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
        />
      </div>

      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-6 space-y-3">
        {filtered.map((log) => (
          <article
            key={log.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs text-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-bold text-emerald-800">
                {log.action}
              </span>
              <span className="text-xs text-slate-500">
                {new Date(log.created_at).toLocaleString()}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              Entity: <strong>{log.entity_type}</strong> · ID:{" "}
              <code className="font-mono">{log.entity_id}</code>
            </p>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
              {JSON.stringify(log.details, null, 2)}
            </pre>
          </article>
        ))}
        {filtered.length === 0 && !error && (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            No audit logs match this filter.
          </p>
        )}
      </div>
    </div>
  );
}
