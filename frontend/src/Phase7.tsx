import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { responseError } from "./api";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api/v1";

type Property = { id: string; title: string; address: string; application_status: string };
type Listing = {
  id: string;
  property_id: string;
  property_title: string;
  property_type: string;
  address: string;
  area_sq_meters: number;
  description: string | null;
  asking_price: number;
};
type TransferRequest = {
  id: string;
  property_id: string;
  property_title: string;
  property_type: string;
  address: string;
  requester_name: string;
  target_owner_name: string;
  target_owner_email: string;
  status: "pending" | "approved" | "rejected" | "completed" | "failed";
  decision_remark: string | null;
  blockchain_transaction_status: "pending" | "confirmed" | "failed" | null;
  blockchain_transaction_hash: string | null;
  blockchain_error: string | null;
  created_at: string;
  completed_at: string | null;
};
type TaxRecord = {
  id: string;
  property_id: string;
  property_title: string;
  tax_year: number;
  amount: number;
  payment_status: "unpaid" | "paid" | "overdue";
};
type Notice = {
  id: string;
  property_id: string | null;
  property_title: string | null;
  title: string;
  body: string;
  created_at: string;
};

function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` };
}

async function loadJson<T>(path: string, token: string): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, { headers: authHeaders(token) });
  if (!response.ok) throw new Error(await responseError(response, "Unable to load records."));
  return await response.json() as T;
}

export function CitizenPhase7({ token }: { token: string }) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [transfers, setTransfers] = useState<TransferRequest[]>([]);
  const [taxes, setTaxes] = useState<TaxRecord[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [propertyData, listingData, transferData, taxData, noticeData] = await Promise.all([
        loadJson<Property[]>("/properties", token),
        loadJson<Listing[]>("/marketplace/listings", token),
        loadJson<TransferRequest[]>("/ownership-transfers/mine", token),
        loadJson<TaxRecord[]>("/taxes/mine", token),
        loadJson<Notice[]>("/notices", token),
      ]);
      setProperties(propertyData);
      setListings(listingData);
      setTransfers(transferData);
      setTaxes(taxData);
      setNotices(noticeData);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load citizen services.");
    }
  }, [token]);

  // State changes only after the asynchronous request resolves.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  async function submit(path: string, method: "POST" | "DELETE", body?: object) {
    setMessage("");
    setError("");
    try {
      const response = await fetch(`${apiBaseUrl}${path}`, {
        method,
        headers: { ...authHeaders(token), ...(body ? { "Content-Type": "application/json" } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (!response.ok) throw new Error(await responseError(response, "The request could not be completed."));
      setMessage(method === "DELETE" ? "Marketplace listing closed." : "Request submitted.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The request could not be completed.");
    }
  }

  function createListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const propertyId = String(form.get("property_id"));
    void submit("/marketplace/listings", "POST", {
      property_id: propertyId,
      asking_price: Number(form.get("asking_price")),
    });
    event.currentTarget.reset();
  }

  function requestTransfer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const propertyId = String(form.get("property_id"));
    const email = String(form.get("target_owner_email"));
    void submit("/ownership-transfers", "POST", { property_id: propertyId, target_owner_email: email });
    event.currentTarget.reset();
  }

  const ownedApproved = properties.filter((property) => property.application_status === "approved");
  return <section className="mt-12 space-y-8 border-t border-slate-200 pt-8">
    <div>
      <h2 className="text-3xl font-bold text-slate-900">Marketplace and citizen services</h2>
      <p className="mt-2 text-slate-600">Browse listings, express purchase interest, and request officially reviewed ownership transfers. Payments are not handled here.</p>
    </div>
    {message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

    <div className="grid gap-5 lg:grid-cols-2">
      <form onSubmit={createListing} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h3 className="text-xl font-bold">List an approved property</h3>
        <label className="mt-4 block text-sm font-semibold">Property <span className="text-red-700">*</span>
          <select name="property_id" required disabled={ownedApproved.length === 0} className="mt-1.5 w-full rounded-lg border border-slate-300 p-2.5">
            {ownedApproved.map((property) => <option key={property.id} value={property.id}>{property.title}</option>)}
          </select>
        </label>
        <label className="mt-3 block text-sm font-semibold">Asking price <span className="text-red-700">*</span>
          <input name="asking_price" type="number" min="0.01" step="0.01" required className="mt-1.5 w-full rounded-lg border border-slate-300 p-2.5" />
          <span className="mt-1 block text-xs font-normal text-slate-500">Enter a positive amount; no payment is collected.</span>
        </label>
        <button disabled={ownedApproved.length === 0} className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 font-bold text-white disabled:opacity-50">Publish listing</button>
      </form>

      <form onSubmit={requestTransfer} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h3 className="text-xl font-bold">Request ownership transfer</h3>
        <label className="mt-4 block text-sm font-semibold">Property <span className="text-red-700">*</span>
          <select name="property_id" required disabled={ownedApproved.length === 0} className="mt-1.5 w-full rounded-lg border border-slate-300 p-2.5">
            {ownedApproved.map((property) => <option key={property.id} value={property.id}>{property.title}</option>)}
          </select>
        </label>
        <label className="mt-3 block text-sm font-semibold">Recipient citizen email <span className="text-red-700">*</span>
          <input name="target_owner_email" type="email" required maxLength={320} className="mt-1.5 w-full rounded-lg border border-slate-300 p-2.5" />
        </label>
        <p className="mt-1 text-xs text-slate-500">An official must approve the request before ownership changes.</p>
        <button disabled={ownedApproved.length === 0} className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 font-bold text-white disabled:opacity-50">Submit transfer request</button>
      </form>
    </div>

    <div>
      <div className="flex items-center justify-between gap-3"><h3 className="text-2xl font-bold">Available properties</h3><button onClick={() => void load()} className="text-sm font-semibold text-emerald-800 underline">Refresh</button></div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {listings.map((listing) => <article key={listing.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h4 className="font-bold">{listing.property_title}</h4>
          <p className="mt-1 text-sm text-slate-600">{listing.property_type} · {listing.area_sq_meters} m²</p>
          <p className="mt-1 text-sm text-slate-600">{listing.address}</p>
          <p className="mt-3 text-lg font-bold text-emerald-800">Asking price: {listing.asking_price.toLocaleString()}</p>
          {listing.description && <p className="mt-2 text-sm text-slate-600">{listing.description}</p>}
          <button onClick={() => void submit(`/marketplace/listings/${listing.id}/interest`, "POST", { message: null })} className="mt-4 rounded-lg border border-emerald-700 px-3 py-2 text-sm font-bold text-emerald-800">Express purchase interest</button>
        </article>)}
        {listings.length === 0 && <p className="rounded-xl bg-white p-5 text-sm text-slate-600">There are no active listings.</p>}
      </div>
    </div>

    <div className="grid gap-5 lg:grid-cols-2">
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h3 className="text-xl font-bold">Ownership-transfer requests</h3>
        <div className="mt-4 space-y-3">
          {transfers.map((transfer) => <article key={transfer.id} className="rounded-xl bg-slate-50 p-4 text-sm">
            <div className="flex flex-wrap justify-between gap-2"><p className="font-semibold">{transfer.property_title}</p><span className="font-bold">{transfer.status}</span></div>
            <p className="mt-1 text-slate-600">From {transfer.requester_name} to {transfer.target_owner_name}</p>
            {transfer.decision_remark && <p className="mt-2">Official remark: {transfer.decision_remark}</p>}
            {transfer.blockchain_transaction_hash && <p className="mt-2 break-all font-mono text-xs">Blockchain transaction: {transfer.blockchain_transaction_hash}</p>}
            {transfer.blockchain_error && <p className="mt-2 text-red-700">{transfer.blockchain_error}</p>}
          </article>)}
          {transfers.length === 0 && <p className="text-sm text-slate-600">No transfer requests yet.</p>}
        </div>
      </section>
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h3 className="text-xl font-bold">Property taxes</h3>
        <div className="mt-4 space-y-3">
          {taxes.map((tax) => <article key={tax.id} className="flex flex-wrap justify-between gap-2 rounded-xl bg-slate-50 p-4 text-sm">
            <p className="font-semibold">{tax.property_title} · {tax.tax_year}</p><p>{tax.amount.toLocaleString()} — {tax.payment_status}</p>
          </article>)}
          {taxes.length === 0 && <p className="text-sm text-slate-600">No tax records are available.</p>}
        </div>
      </section>
    </div>
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <h3 className="text-xl font-bold">Government notices</h3>
      <div className="mt-4 space-y-3">
        {notices.map((notice) => <article key={notice.id} className="rounded-xl bg-slate-50 p-4">
          <p className="font-semibold">{notice.title}</p>
          <p className="mt-1 text-sm text-slate-600">{notice.property_title ?? "All citizens"} · {new Date(notice.created_at).toLocaleString()}</p>
          <p className="mt-3 whitespace-pre-wrap text-sm">{notice.body}</p>
        </article>)}
        {notices.length === 0 && <p className="text-sm text-slate-600">No notices are available.</p>}
      </div>
    </section>
  </section>;
}

export function GovernmentPhase7({ token }: { token: string }) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [transfers, setTransfers] = useState<TransferRequest[]>([]);
  const [taxes, setTaxes] = useState<TaxRecord[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const currentYear = new Date().getFullYear();

  const load = useCallback(async () => {
    try {
      const [applicationData, transferData, taxData, noticeData] = await Promise.all([
        loadJson<{ property_id: string; property_title: string; address: string; status: string }[]>(
          "/government/applications?status_filter=approved",
          token,
        ),
        loadJson<TransferRequest[]>("/government/ownership-transfers", token),
        loadJson<TaxRecord[]>("/government/taxes", token),
        loadJson<Notice[]>("/government/notices", token),
      ]);
      setProperties(applicationData.map((item) => ({
        id: item.property_id,
        title: item.property_title,
        address: item.address,
        application_status: item.status,
      })));
      setTransfers(transferData);
      setTaxes(taxData);
      setNotices(noticeData);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load government services.");
    }
  }, [token]);

  // State changes only after the asynchronous request resolves.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  async function send(path: string, method: "POST" | "PATCH", body: object) {
    setMessage("");
    setError("");
    try {
      const response = await fetch(`${apiBaseUrl}${path}`, {
        method,
        headers: { ...authHeaders(token), "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error(await responseError(response, "The action could not be completed."));
      setMessage("The action was completed.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The action could not be completed.");
    }
  }

  function addTax(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void send("/government/taxes", "POST", {
      property_id: String(form.get("property_id")),
      tax_year: Number(form.get("tax_year")),
      amount: Number(form.get("amount")),
      payment_status: "unpaid",
    });
    event.currentTarget.reset();
  }

  function addNotice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const propertyId = String(form.get("property_id") ?? "");
    void send("/government/notices", "POST", {
      property_id: propertyId || null,
      title: String(form.get("title")),
      body: String(form.get("body")),
    });
    event.currentTarget.reset();
  }

  async function decideTransfer(request: TransferRequest, decision: "approved" | "rejected") {
    const remark = window.prompt(`Enter an official remark to ${decision} this request:`);
    if (remark === null) return;
    if (remark.trim().length < 3) {
      window.alert("Enter a remark of at least 3 characters.");
      return;
    }
    await send(`/government/ownership-transfers/${request.id}/decision`, "POST", {
      decision,
      remark: remark.trim(),
    });
  }

  async function updateTax(tax: TaxRecord, paymentStatus: TaxRecord["payment_status"]) {
    await send(`/government/taxes/${tax.id}`, "PATCH", { payment_status: paymentStatus });
  }

  return <section className="mt-12 space-y-8 border-t border-slate-200 pt-8">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h2 className="text-3xl font-bold text-slate-900">Marketplace and civic administration</h2><p className="mt-2 text-slate-600">Review transfers, administer property taxes, and publish notices.</p></div>
      <button onClick={() => void load()} className="text-sm font-semibold text-emerald-800 underline">Refresh Phase 7 records</button>
    </div>
    {message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <h3 className="text-xl font-bold">Ownership-transfer review</h3>
      <p className="mt-1 text-sm text-slate-600">Blockchain-backed ownership changes are applied in PostgreSQL only after a successful transaction receipt. Approved or failed requests can be retried safely.</p>
      <div className="mt-4 space-y-3">
        {transfers.map((request) => <article key={request.id} className="rounded-xl bg-slate-50 p-4 text-sm">
          <div className="flex flex-wrap justify-between gap-2"><p className="font-semibold">{request.property_title}</p><span className="font-bold">{request.status}{request.blockchain_transaction_status ? ` · chain ${request.blockchain_transaction_status}` : ""}</span></div>
          <p className="mt-1 text-slate-600">{request.requester_name} → {request.target_owner_name} ({request.target_owner_email})</p>
          {request.decision_remark && <p className="mt-2">Remark: {request.decision_remark}</p>}
          {request.blockchain_transaction_hash && <p className="mt-2 break-all font-mono text-xs">Tx: {request.blockchain_transaction_hash}</p>}
          {request.blockchain_error && <p className="mt-2 text-red-700">{request.blockchain_error}</p>}
          <div className="mt-3 flex gap-2">
            {(request.status === "pending" || request.status === "failed" || request.status === "approved") && <button onClick={() => void decideTransfer(request, "approved")} className="rounded-lg bg-emerald-700 px-3 py-2 font-bold text-white">{request.status === "pending" ? "Approve" : "Approve / retry"}</button>}
            {request.status === "pending" && <button onClick={() => void decideTransfer(request, "rejected")} className="rounded-lg bg-red-700 px-3 py-2 font-bold text-white">Reject</button>}
          </div>
        </article>)}
        {transfers.length === 0 && <p className="text-sm text-slate-600">No transfer requests are waiting for review.</p>}
      </div>
    </section>

    <div className="grid gap-5 lg:grid-cols-2">
      <form onSubmit={addTax} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h3 className="text-xl font-bold">Add property tax record</h3>
        <label className="mt-4 block text-sm font-semibold">Property <span className="text-red-700">*</span>
          <select name="property_id" required disabled={properties.length === 0} className="mt-1.5 w-full rounded-lg border border-slate-300 p-2.5">
            {properties.map((property) => <option key={property.id} value={property.id}>{property.title}</option>)}
          </select>
        </label>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">Tax year <span className="text-red-700">*</span><input name="tax_year" type="number" min="2000" max="2100" defaultValue={currentYear} required className="mt-1.5 w-full rounded-lg border border-slate-300 p-2.5" /></label>
          <label className="text-sm font-semibold">Amount <span className="text-red-700">*</span><input name="amount" type="number" min="0.01" step="0.01" required className="mt-1.5 w-full rounded-lg border border-slate-300 p-2.5" /></label>
        </div>
        <button disabled={properties.length === 0} className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 font-bold text-white disabled:opacity-50">Save tax record</button>
      </form>

      <form onSubmit={addNotice} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h3 className="text-xl font-bold">Publish government notice</h3>
        <label className="mt-4 block text-sm font-semibold">Audience <span className="text-red-700">*</span>
          <select name="property_id" className="mt-1.5 w-full rounded-lg border border-slate-300 p-2.5"><option value="">All citizens</option>{properties.map((property) => <option key={property.id} value={property.id}>{property.title}</option>)}</select>
        </label>
        <label className="mt-3 block text-sm font-semibold">Title <span className="text-red-700">*</span><input name="title" minLength={3} maxLength={160} required className="mt-1.5 w-full rounded-lg border border-slate-300 p-2.5" /></label>
        <label className="mt-3 block text-sm font-semibold">Notice <span className="text-red-700">*</span><textarea name="body" minLength={10} maxLength={5000} required className="mt-1.5 min-h-24 w-full rounded-lg border border-slate-300 p-2.5" /></label>
        <button className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 font-bold text-white">Publish notice</button>
      </form>
    </div>

    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <h3 className="text-xl font-bold">Tax records</h3>
      <div className="mt-4 space-y-3">
        {taxes.map((tax) => <article key={tax.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4 text-sm">
          <p className="font-semibold">{tax.property_title} · {tax.tax_year} · {tax.amount.toLocaleString()}</p>
          <select aria-label={`Payment status for ${tax.property_title} ${tax.tax_year}`} value={tax.payment_status} onChange={(event) => void updateTax(tax, event.target.value as TaxRecord["payment_status"])} className="rounded-lg border border-slate-300 p-2">
            <option value="unpaid">Unpaid</option><option value="paid">Paid</option><option value="overdue">Overdue</option>
          </select>
        </article>)}
        {taxes.length === 0 && <p className="text-sm text-slate-600">No tax records have been created.</p>}
      </div>
    </section>
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <h3 className="text-xl font-bold">Published notices</h3>
      <div className="mt-4 space-y-3">
        {notices.map((notice) => <article key={notice.id} className="rounded-xl bg-slate-50 p-4">
          <p className="font-semibold">{notice.title} · {notice.property_title ?? "All citizens"}</p><p className="mt-2 whitespace-pre-wrap text-sm">{notice.body}</p>
        </article>)}
        {notices.length === 0 && <p className="text-sm text-slate-600">No notices have been published.</p>}
      </div>
    </section>
  </section>;
}
