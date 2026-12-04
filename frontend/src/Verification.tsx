import { useEffect, useState } from "react";
import { apiBaseUrl, responseError } from "./api";
import { Link } from "./router";

type Verification = {
  property_title: string;
  property_type: string;
  area_sq_meters: number;
  registration_status: string;
  blockchain_status: string | null;
  blockchain_transaction_hash: string | null;
  blockchain_block_number: number | null;
  blockchain_confirmed_at: string | null;
};

export function VerificationPage({ token }: { token: string }) {
  const [record, setRecord] = useState<Verification | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch(`${apiBaseUrl}/verification/${encodeURIComponent(token)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(await responseError(response, "Verification record not found."));
        setRecord((await response.json()) as Verification);
      })
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : "Unable to verify property."),
      );
  }, [token]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <section className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xs">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
          Public Property Verification
        </p>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">TerraLedger Title Proof</h1>
        {error && (
          <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </p>
        )}
        {!error && !record && (
          <p className="mt-5 text-sm text-slate-600">Loading verification record...</p>
        )}
        {record && (
          <>
            <dl className="mt-6 grid gap-4 rounded-2xl bg-slate-50 p-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold text-slate-500">Property</dt>
                <dd className="mt-1 font-bold text-slate-900">{record.property_title}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500">Type</dt>
                <dd className="mt-1 font-bold text-slate-900">{record.property_type}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500">Area</dt>
                <dd className="mt-1 font-bold text-slate-900">{record.area_sq_meters} m²</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500">Registration status</dt>
                <dd className="mt-1 font-bold capitalize text-slate-900">
                  {record.registration_status}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold text-slate-500">Blockchain status</dt>
                <dd className="mt-1 font-bold capitalize text-slate-900">
                  {record.blockchain_status ?? "Not registered on chain"}
                </dd>
              </div>
            </dl>
            {record.blockchain_transaction_hash && (
              <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
                <p className="font-bold">Blockchain registration transaction</p>
                <p className="mt-2 break-all font-mono text-xs">
                  {record.blockchain_transaction_hash}
                </p>
                {record.blockchain_block_number !== null && (
                  <p className="mt-2 text-xs">Block {record.blockchain_block_number}</p>
                )}
                {record.blockchain_confirmed_at && (
                  <p className="mt-1 text-xs">
                    Confirmed {new Date(record.blockchain_confirmed_at).toLocaleString()}
                  </p>
                )}
              </div>
            )}
            <p className="mt-6 text-xs text-slate-500">
              This public page omits owner identity, street address, IPFS CIDs, and private documents.
            </p>
          </>
        )}
        <Link to="/" className="mt-6 inline-block text-sm font-bold text-emerald-700 underline">
          ← Return to TerraLedger Home
        </Link>
      </section>
    </div>
  );
}
