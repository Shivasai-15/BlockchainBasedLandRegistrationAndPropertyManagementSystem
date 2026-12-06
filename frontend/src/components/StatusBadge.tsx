import type { ApplicationStatus, BlockchainStatus, TaxRecord, TransferRequest } from "../types";

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const styles: Record<ApplicationStatus, string> = {
    draft: "bg-slate-100/90 text-slate-700 ring-slate-300/70",
    submitted: "bg-amber-50 text-amber-800 ring-amber-300/70",
    approved: "bg-emerald-50 text-emerald-800 ring-emerald-300/70",
    rejected: "bg-rose-50 text-rose-800 ring-rose-300/70",
  };
  const dots: Record<ApplicationStatus, string> = {
    draft: "bg-slate-400",
    submitted: "bg-amber-500",
    approved: "bg-emerald-600",
    rejected: "bg-rose-600",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status]}`} aria-hidden="true" />
      {status}
    </span>
  );
}

export function BlockchainStatusBadge({ status }: { status: BlockchainStatus | null }) {
  if (!status) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100/90 px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-200">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" aria-hidden="true" />
        Not on chain
      </span>
    );
  }
  const styles: Record<BlockchainStatus, string> = {
    pending: "bg-amber-50 text-amber-800 ring-amber-300/70",
    confirmed: "bg-emerald-50 text-emerald-800 ring-emerald-300/70",
    failed: "bg-rose-50 text-rose-800 ring-rose-300/70",
  };
  const dots: Record<BlockchainStatus, string> = {
    pending: "bg-amber-500 animate-pulse",
    confirmed: "bg-emerald-600",
    failed: "bg-rose-600",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status]}`} aria-hidden="true" />
      Chain: {status}
    </span>
  );
}

export function TransferStatusBadge({ status }: { status: TransferRequest["status"] }) {
  const styles: Record<TransferRequest["status"], string> = {
    pending: "bg-amber-50 text-amber-800 ring-amber-300/70",
    approved: "bg-teal-50 text-teal-800 ring-teal-300/70",
    completed: "bg-emerald-50 text-emerald-800 ring-emerald-300/70",
    rejected: "bg-rose-50 text-rose-800 ring-rose-300/70",
    failed: "bg-rose-50 text-rose-800 ring-rose-300/70",
  };
  const dots: Record<TransferRequest["status"], string> = {
    pending: "bg-amber-500",
    approved: "bg-teal-600 animate-pulse",
    completed: "bg-emerald-600",
    rejected: "bg-rose-600",
    failed: "bg-rose-600",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status]}`} aria-hidden="true" />
      {status}
    </span>
  );
}

export function TaxStatusBadge({ status }: { status: TaxRecord["payment_status"] }) {
  const styles: Record<TaxRecord["payment_status"], string> = {
    paid: "bg-emerald-50 text-emerald-800 ring-emerald-300/70",
    unpaid: "bg-amber-50 text-amber-800 ring-amber-300/70",
    overdue: "bg-rose-50 text-rose-800 ring-rose-300/70",
  };
  const dots: Record<TaxRecord["payment_status"], string> = {
    paid: "bg-emerald-600",
    unpaid: "bg-amber-500",
    overdue: "bg-rose-600",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status]}`} aria-hidden="true" />
      {status}
    </span>
  );
}
