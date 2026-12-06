import { useEffect, useState } from "react";
import { apiBaseUrl, responseError } from "./api";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  DownloadIcon,
  LockIcon,
  QrCodeIcon,
  ShieldCheckIcon,
} from "./components/Icons";
import { AlertBanner, CopyValueButton } from "./components/UI";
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
        if (!response.ok) {
          throw new Error(await responseError(response, "Verification record not found."));
        }
        setRecord((await response.json()) as Verification);
      })
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : "Unable to verify property."),
      );
  }, [token]);

  const qrUrl = `${apiBaseUrl}/verification/${encodeURIComponent(token)}/qr`;
  const isChainConfirmed = record?.blockchain_status === "confirmed";

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 animate-fade-up">
      <section className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-lg">
        <div className="bg-[#071A15] bg-civic-grid px-7 py-7 text-white sm:px-9">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-200">
                <QrCodeIcon size={13} /> Public Property Verification
              </span>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                TerraLedger Title Proof
              </h1>
            </div>
            {record && (
              <span
                className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-bold ring-1 ${
                  isChainConfirmed
                    ? "bg-emerald-500/15 text-emerald-200 ring-emerald-400/40"
                    : "bg-white/10 text-slate-200 ring-white/20"
                }`}
              >
                <ShieldCheckIcon size={16} />
                {isChainConfirmed ? "Verified On-Chain" : `Status: ${record.registration_status}`}
              </span>
            )}
          </div>
        </div>

        <div className="p-7 sm:p-9">
          {error && <AlertBanner tone="error">{error}</AlertBanner>}

          {!error && !record && (
            <div className="space-y-4 py-6">
              <div className="h-6 w-48 animate-pulse rounded-lg bg-slate-200" />
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="h-20 animate-pulse rounded-2xl bg-slate-100" />
                <div className="h-20 animate-pulse rounded-2xl bg-slate-100" />
              </div>
            </div>
          )}

          {record && (
            <>
              <div className="grid gap-6 md:grid-cols-12">
                <dl className="grid gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-5 sm:grid-cols-2 md:col-span-8">
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Property Title
                    </dt>
                    <dd className="mt-1 text-base font-bold text-slate-900">
                      {record.property_title}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Property Type
                    </dt>
                    <dd className="mt-1 font-bold text-slate-900">{record.property_type}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Surveyed Area
                    </dt>
                    <dd className="mt-1 tabular-nums font-bold text-slate-900">
                      {record.area_sq_meters} m²
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Registration Status
                    </dt>
                    <dd className="mt-1 font-bold capitalize text-slate-900">
                      {record.registration_status}
                    </dd>
                  </div>
                  <div className="sm:col-span-2 border-t border-slate-200/80 pt-3">
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Blockchain Registry Status
                    </dt>
                    <dd className="mt-1 flex items-center gap-2 font-bold capitalize text-slate-900">
                      {isChainConfirmed && (
                        <CheckCircleIcon size={16} className="text-emerald-600" />
                      )}
                      <span>{record.blockchain_status ?? "Not registered on chain"}</span>
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50/75 p-5 text-center md:col-span-4">
                  <img
                    src={qrUrl}
                    alt={`QR verification code for ${record.property_title}`}
                    width="120"
                    height="120"
                    className="rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs"
                  />
                  <p className="mt-3 text-xs font-bold text-slate-800">Capability QR</p>
                  <a
                    href={qrUrl}
                    download={`verify-${token}.png`}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:border-emerald-300"
                  >
                    <DownloadIcon size={13} />
                    <span>Save PNG</span>
                  </a>
                </div>
              </div>

              {record.blockchain_transaction_hash && (
                <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 text-sm text-emerald-950">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="inline-flex items-center gap-2 font-bold">
                      <ShieldCheckIcon size={17} className="text-emerald-700" />
                      <span>Blockchain Registration Transaction</span>
                    </p>
                    <CopyValueButton value={record.blockchain_transaction_hash} label="Copy Tx" />
                  </div>
                  <p className="mt-2.5 break-all rounded-xl bg-white/80 px-3 py-2 font-mono text-xs text-slate-800 ring-1 ring-emerald-700/10">
                    {record.blockchain_transaction_hash}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-emerald-900/80">
                    {record.blockchain_block_number !== null && (
                      <span className="tabular-nums font-semibold">
                        Block #{record.blockchain_block_number}
                      </span>
                    )}
                    {record.blockchain_confirmed_at && (
                      <span>
                        Confirmed {new Date(record.blockchain_confirmed_at).toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                <LockIcon size={15} className="mt-0.5 text-slate-400" />
                <p>
                  Privacy safeguard: This public page intentionally omits owner identity, street
                  address, IPFS CIDs, document hashes, and private documents.
                </p>
              </div>
            </>
          )}

          <div className="mt-7 border-t border-slate-100 pt-5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 transition hover:text-emerald-950"
            >
              <span>Return to TerraLedger Home</span>
              <ArrowRightIcon size={14} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
