import { useState } from "react";
import type { ReactNode } from "react";
import { Link } from "../router";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  CheckIcon,
  CopyIcon,
} from "./Icons";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200/80 pb-6 animate-fade-up">
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-950/5 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-800 ring-1 ring-emerald-800/15">
          {eyebrow}
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          {title}
        </h1>
        {description && (
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </header>
  );
}

export function AlertBanner({
  tone,
  children,
}: {
  tone: "success" | "error";
  children: ReactNode;
}) {
  const isSuccess = tone === "success";
  return (
    <div
      role={isSuccess ? "status" : "alert"}
      className={`mb-5 flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm shadow-2xs animate-fade-up ${
        isSuccess
          ? "border-emerald-200 bg-emerald-50/90 text-emerald-950"
          : "border-rose-200 bg-rose-50/90 text-rose-900"
      }`}
    >
      {isSuccess ? (
        <CheckCircleIcon size={18} className="mt-0.5 text-emerald-700" />
      ) : (
        <AlertCircleIcon size={18} className="mt-0.5 text-rose-600" />
      )}
      <div className="min-w-0 flex-1 font-medium leading-relaxed">{children}</div>
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
  icon,
  to,
  tone = "emerald",
}: {
  label: string;
  value: string | number;
  sub: string;
  icon: ReactNode;
  to?: string;
  tone?: "emerald" | "amber" | "slate" | "teal";
}) {
  const iconTone: Record<"emerald" | "amber" | "slate" | "teal", string> = {
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
    amber: "bg-amber-50 text-amber-700 ring-amber-600/15",
    slate: "bg-slate-100 text-slate-700 ring-slate-600/10",
    teal: "bg-teal-50 text-teal-700 ring-teal-600/15",
  };

  const inner = (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
        <span
          className={`grid h-9 w-9 place-items-center rounded-xl ring-1 ring-inset transition-transform duration-200 group-hover:scale-105 ${iconTone[tone]}`}
        >
          {icon}
        </span>
      </div>
      <div className="mt-4">
        <p className="tabular-nums text-3xl font-extrabold tracking-tight text-slate-900">
          {value}
        </p>
        <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
          <span>{sub}</span>
          {to && (
            <ArrowRightIcon
              size={13}
              className="transition-transform duration-200 group-hover:translate-x-0.5"
            />
          )}
        </p>
      </div>
    </div>
  );

  const cardClass =
    "group block rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-emerald-300/80 hover:shadow-md";

  if (to) {
    return (
      <Link to={to} className={cardClass}>
        {inner}
      </Link>
    );
  }
  return <div className={cardClass}>{inner}</div>;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300/90 bg-white/80 px-6 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-500">
        {icon}
      </span>
      <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function CopyValueButton({
  value,
  label = "Copy",
}: {
  value: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      title={`Copy ${label}`}
      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-800"
    >
      {copied ? (
        <>
          <CheckIcon size={12} className="text-emerald-600" />
          <span className="text-emerald-700">Copied</span>
        </>
      ) : (
        <>
          <CopyIcon size={12} />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
