import { useState } from "react";
import type { FormEvent } from "react";
import { apiFetchJson } from "../api";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BellIcon,
  BuildingIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClockIcon,
  EyeIcon,
  EyeOffIcon,
  LandmarkIcon,
  LayersIcon,
  LockIcon,
  MapPinIcon,
  QrCodeIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UploadCloudIcon,
  UserCheckIcon,
} from "../components/Icons";
import { AlertBanner, PageHeader } from "../components/UI";
import {
  FAQS,
  PLATFORM_STATS,
  PROPERTY_IMAGES,
  SHOWCASE_MARKETPLACE_LISTINGS,
} from "../data/sampleData";
import { navigate } from "../navigation";
import { formatCurrencyAmount } from "../preferences";
import { Link } from "../router";
import type { AuthMode, Session } from "../types";

export function HomePage({ session }: { session: Session | null }) {
  const [verifyToken, setVerifyToken] = useState("");

  function handleQuickVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = verifyToken.trim();
    if (!cleaned) return;
    navigate(`/verify/${encodeURIComponent(cleaned)}`);
  }

  const statIcons = [
    <LockIcon key="lock" size={18} />,
    <MapPinIcon key="map" size={18} />,
    <ShieldCheckIcon key="shield" size={18} />,
    <QrCodeIcon key="qr" size={18} />,
  ];

  const pipelineSteps = [
    {
      step: "01",
      title: "Draft Parcel & GIS Map",
      body: "Create a draft parcel record and trace its polygon boundary. PostGIS checks for spatial overlaps in local UTM coordinates.",
      icon: <LayersIcon size={20} />,
    },
    {
      step: "02",
      title: "Encrypted IPFS Upload",
      body: "Upload PDF, JPEG, or PNG deeds. Files are AES-256-GCM encrypted before reaching Kubo IPFS; only hashes are saved.",
      icon: <UploadCloudIcon size={20} />,
    },
    {
      step: "03",
      title: "Government Review",
      body: "Authorized officials inspect decrypted documents, review spatial boundaries, and record an audited decision.",
      icon: <UserCheckIcon size={20} />,
    },
    {
      step: "04",
      title: "On-Chain & QR Title",
      body: "Approved applications anchor on PropertyRegistry.sol with opaque references and receive a privacy-safe public QR link.",
      icon: <QrCodeIcon size={20} />,
    },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#071A15] bg-civic-grid text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-7 animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              Smart Contracts · AES-256-GCM IPFS · PostGIS UTM
            </span>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              Land registration engineered for{" "}
              <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-amber-200 bg-clip-text text-transparent">
                permanence and privacy.
              </span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Manage draft properties, validate parcel boundaries against PostGIS spatial records,
              store encrypted title deeds on IPFS, and anchor official registrations on-chain
              without exposing private personal data.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              {session ? (
                <Link
                  to={session.user.role === "government" ? "/government" : "/dashboard"}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-950/40 transition hover:-translate-y-0.5 hover:bg-emerald-400"
                >
                  <span>
                    Open {session.user.role === "government" ? "Official" : "Citizen"} Dashboard
                  </span>
                  <ArrowRightIcon size={16} />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-950/40 transition hover:-translate-y-0.5 hover:bg-emerald-400"
                  >
                    <span>Citizen Sign In</span>
                    <ArrowRightIcon size={16} />
                  </Link>
                  <Link
                    to="/login?mode=register"
                    className="rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-xs transition hover:border-white/30 hover:bg-white/10"
                  >
                    Create Citizen Account
                  </Link>
                </>
              )}
              <Link
                to="/marketplace"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-950/50 px-5 py-3.5 text-sm font-bold text-emerald-200 transition hover:bg-emerald-900/60"
              >
                <span>Explore Marketplace</span>
                <ArrowUpRightIcon size={15} />
              </Link>
            </div>

            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-2.5 border-t border-white/10 pt-6 text-xs font-medium text-slate-300">
              <span className="inline-flex items-center gap-2">
                <CheckCircleIcon size={15} className="text-emerald-400" /> Zero personal data stored on-chain
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircleIcon size={15} className="text-emerald-400" /> Shared parcel edges permitted (≤ 0.01 m²)
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircleIcon size={15} className="text-emerald-400" /> Receipt-confirmed ownership updates
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 animate-fade-up-delay-1">
            <div className="overflow-hidden rounded-3xl border border-white/15 bg-white/[0.06] p-2 shadow-2xl backdrop-blur-md">
              <div className="overflow-hidden rounded-2xl bg-slate-950">
                <div className="relative h-56 overflow-hidden">
                  <img
                    src={PROPERTY_IMAGES.residential}
                    alt="Verified residential property illustration"
                    className="h-full w-full object-cover transition duration-500 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
                  <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-slate-950/80 px-3 py-1 text-[11px] font-bold text-emerald-300 ring-1 ring-white/15 backdrop-blur-sm">
                    <ShieldCheckIcon size={13} /> Tamper-Evident Title Proof
                  </div>
                </div>
                <div className="p-6">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-400">
                    Instant Title Verification
                  </p>
                  <h2 className="mt-1.5 text-lg font-bold text-white">
                    Verify a property using its QR token
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    Enter a public verification token to inspect registration status and on-chain
                    transaction proof without exposing private owner data.
                  </p>
                  <form onSubmit={handleQuickVerify} className="mt-4 flex gap-2">
                    <input
                      value={verifyToken}
                      onChange={(event) => setVerifyToken(event.target.value)}
                      placeholder="Paste verification token..."
                      aria-label="Property verification token"
                      className="min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2.5 font-mono text-xs text-white placeholder:font-sans placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
                    >
                      <QrCodeIcon size={15} />
                      <span>Verify</span>
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Architecture Highlights */}
      <section className="mx-auto -mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-fade-up-delay-2">
          {PLATFORM_STATS.map((stat, idx) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-emerald-300/80 hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-800">
                  {stat.label}
                </p>
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-700/10">
                  {statIcons[idx]}
                </span>
              </div>
              <p className="mt-3 font-display text-2xl font-extrabold tracking-tight text-slate-900">
                {stat.value}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{stat.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Four-stage Pipeline */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-950/5 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-800 ring-1 ring-emerald-800/15">
              How It Works
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Four-stage land registration pipeline
            </h2>
          </div>
          <Link
            to="/about"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-emerald-800 shadow-2xs transition hover:border-emerald-300 hover:bg-emerald-50/40"
          >
            <span>Read full architecture</span>
            <ArrowRightIcon size={15} />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {pipelineSteps.map((item) => (
            <article
              key={item.step}
              className="group relative flex flex-col rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-emerald-300/80 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-900 text-emerald-100 shadow-xs transition-transform duration-200 group-hover:scale-105">
                  {item.icon}
                </span>
                <span className="font-mono text-xs font-bold tracking-widest text-slate-400">
                  STEP {item.step}
                </span>
              </div>
              <h3 className="mt-5 text-lg font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Featured Marketplace Showcase */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800 ring-1 ring-amber-600/20">
              Featured Properties
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Marketplace showcase
            </h2>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 transition hover:text-emerald-950"
          >
            <span>Browse all properties</span>
            <ArrowRightIcon size={15} />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {SHOWCASE_MARKETPLACE_LISTINGS.map((listing) => (
            <article
              key={listing.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition duration-200 hover:-translate-y-1 hover:border-emerald-300/80 hover:shadow-lg"
            >
              <div className="relative h-48 overflow-hidden bg-slate-100">
                <img
                  src={listing.image}
                  alt={listing.property_title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />
                <span className="absolute left-3 top-3 rounded-full bg-slate-950/80 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                  {listing.verified_badge}
                </span>
                <span className="absolute bottom-3 left-3 rounded-lg bg-white/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800 backdrop-blur-xs">
                  {listing.parcel_code}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  {listing.property_type}
                </p>
                <h3 className="mt-1.5 text-base font-bold leading-snug text-slate-900">
                  {listing.property_title}
                </h3>
                <p className="mt-1.5 flex items-start gap-1 text-xs text-slate-500">
                  <MapPinIcon size={13} className="mt-0.5 text-slate-400" />
                  <span className="line-clamp-2">{listing.address}</span>
                </p>
                <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-3">
                  <p className="tabular-nums text-lg font-extrabold text-slate-900">
                    {formatCurrencyAmount(listing.asking_price)}
                  </p>
                  <span className="tabular-nums text-xs font-semibold text-slate-500">
                    {listing.area_sq_meters} m²
                  </span>
                </div>
                <Link
                  to="/marketplace"
                  className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-700/30 bg-emerald-50/50 px-3 py-2 text-xs font-bold text-emerald-900 transition hover:bg-emerald-800 hover:text-white"
                >
                  <span>View in Marketplace</span>
                  <ArrowRightIcon size={13} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Bottom CTA Band */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl border border-emerald-900/15 bg-gradient-to-br from-emerald-950 via-emerald-900 to-[#0B3B2E] p-8 text-white shadow-lg sm:p-10">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">
              <SparklesIcon size={14} /> Ready to register or verify a parcel?
            </p>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
              Start with a draft property or enter the Official Portal.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-emerald-100/85">
              Draft land details, trace non-overlapping PostGIS boundaries, encrypt deeds on IPFS,
              and track every official review step cleanly.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to={session ? (session.user.role === "government" ? "/government" : "/draft-properties") : "/login?mode=register"}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-emerald-950 shadow-sm transition hover:bg-emerald-50"
            >
              <span>{session ? "Open Workspace" : "Get Started"}</span>
              <ArrowRightIcon size={15} />
            </Link>
            <Link
              to="/login?mode=government"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20"
            >
              <LandmarkIcon size={15} />
              <span>Official Portal</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 animate-fade-up">
      <div className="overflow-hidden rounded-3xl bg-[#071A15] bg-civic-grid p-8 text-white shadow-xl sm:p-12">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-200">
          About TerraLedger
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Privacy-preserving land governance combining PostGIS, IPFS, and Solidity
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Traditional land registries struggle with opaque paperwork, boundary overlaps, and
          document tampering. TerraLedger separates private personal records from public
          verification proofs so citizens retain confidentiality while title status remains
          independently auditable.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {[
          {
            icon: <LandmarkIcon size={20} />,
            title: "Modular FastAPI + PostGIS",
            body: "PostgreSQL with PostGIS serves as the authoritative system of record for users, applications, tax records, notices, audit logs, and spatial parcel polygons.",
          },
          {
            icon: <LockIcon size={20} />,
            title: "AES-256-GCM + IPFS Kubo",
            body: "Supporting deeds are validated by file signature, encrypted on the server using AES-256-GCM before upload, and verified via SHA-256 on every download.",
          },
          {
            icon: <ShieldCheckIcon size={20} />,
            title: "Hardhat & PropertyRegistry.sol",
            body: "Only officially approved applications with documents can be anchored on-chain using domain-separated opaque references—never names, emails, or raw files.",
          },
        ].map((card) => (
          <article
            key={card.title}
            className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition hover:border-emerald-300/80 hover:shadow-md"
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-800 ring-1 ring-emerald-700/15">
              {card.icon}
            </span>
            <h2 className="mt-4 text-lg font-bold text-slate-900">{card.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{card.body}</p>
          </article>
        ))}
      </div>

      <section className="mt-10 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-2xl font-bold text-slate-900">Trust &amp; workflow guarantees</h2>
        <ul className="mt-5 grid gap-3.5 text-sm text-slate-700 sm:grid-cols-2">
          {[
            {
              title: "Approval before blockchain",
              body: "Only officially approved properties with supporting documents can be submitted to the smart contract.",
            },
            {
              title: "Real transaction receipts",
              body: "Ownership and registration status update in PostgreSQL only after a confirmed mined receipt.",
            },
            {
              title: "UTM overlap protection",
              body: "Shared edges (≤ 0.01 m²) are allowed while overlapping parcel areas are rejected automatically.",
            },
            {
              title: "Safe public QR codes",
              body: "Public QR verification exposes registration & transaction state while omitting owner identity and documents.",
            },
          ].map((item) => (
            <li
              key={item.title}
              className="flex items-start gap-3 rounded-xl border border-slate-200/60 bg-slate-50/70 p-4"
            >
              <CheckCircleIcon size={18} className="mt-0.5 text-emerald-700" />
              <div>
                <strong className="text-slate-900">{item.title}:</strong>{" "}
                <span className="text-slate-600">{item.body}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold text-slate-900">Frequently asked questions</h2>
        <div className="mt-5 space-y-3">
          {FAQS.map((faq) => (
            <details
              key={faq.question}
              className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition open:border-emerald-300 open:ring-1 open:ring-emerald-200"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-slate-900">
                <span>{faq.question}</span>
                <ChevronDownIcon
                  size={18}
                  className="text-slate-400 transition-transform duration-200 group-open:rotate-180 group-open:text-emerald-700"
                />
              </summary>
              <p className="mt-3 border-t border-slate-100 pt-3 text-sm leading-relaxed text-slate-600">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}

export function ContactPage() {
  const [submitted, setSubmitted] = useState<{
    name: string;
    email: string;
    topic: string;
    message: string;
  } | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSubmitted({
      name: String(form.get("name") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      topic: String(form.get("topic") ?? "General Inquiry"),
      message: String(form.get("message") ?? "").trim(),
    });
    event.currentTarget.reset();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 animate-fade-up">
      <PageHeader
        eyebrow="Registry Support"
        title="Contact & Helpdesk"
        description="Reach out to the District Land Registration Helpdesk for parcel boundary questions, document encryption troubleshooting, or transfer verification assistance."
      />

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          {[
            {
              icon: <BuildingIcon size={18} />,
              title: "Central Registry Office",
              detail: "Civic Revenue Complex, Plot 14, Shivajinagar, Pune 411005",
            },
            {
              icon: <ClockIcon size={18} />,
              title: "Support Hours",
              detail: "Monday – Friday, 09:30 AM – 05:30 PM IST",
            },
            {
              icon: <BellIcon size={18} />,
              title: "Helpdesk Channels",
              detail: "helpdesk@terraledger.example · +91 20 5550 0148",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-800 ring-1 ring-emerald-700/15">
                {item.icon}
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">{item.title}</p>
                <p className="mt-1 text-sm text-slate-600">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold text-slate-900">Send an inquiry</h2>
            <p className="mt-1 text-xs text-slate-500">
              Demo helpdesk form (preview confirmation only; no external email is dispatched).
            </p>
            {submitted && (
              <div className="mt-4">
                <AlertBanner tone="success">
                  <p className="font-bold">Inquiry recorded for {submitted.name}</p>
                  <p className="mt-0.5 text-xs">
                    Topic: {submitted.topic} · Reply email: {submitted.email}
                  </p>
                </AlertBanner>
              </div>
            )}
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-slate-800">
                  Full name <span className="text-rose-600">*</span>
                  <input
                    name="name"
                    required
                    minLength={2}
                    placeholder="Asha Kulkarni"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-emerald-600 focus:outline-none"
                  />
                </label>
                <label className="block text-sm font-semibold text-slate-800">
                  Email address <span className="text-rose-600">*</span>
                  <input
                    name="email"
                    type="email"
                    required
                    placeholder="asha@example.com"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-emerald-600 focus:outline-none"
                  />
                </label>
              </div>
              <label className="block text-sm font-semibold text-slate-800">
                Topic <span className="text-rose-600">*</span>
                <select
                  name="topic"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-emerald-600 focus:outline-none"
                >
                  <option value="Property Registration">Property Registration &amp; Drafts</option>
                  <option value="GIS Parcel Boundary">GIS Parcel Boundary &amp; Overlaps</option>
                  <option value="IPFS Document Verification">IPFS Document Verification</option>
                  <option value="Ownership Transfer">Ownership Transfer &amp; Taxes</option>
                </select>
              </label>
              <label className="block text-sm font-semibold text-slate-800">
                Message <span className="text-rose-600">*</span>
                <textarea
                  name="message"
                  required
                  minLength={10}
                  rows={4}
                  placeholder="Describe your property query or application reference..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm transition focus:border-emerald-600 focus:outline-none"
                />
              </label>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-6 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-900"
              >
                <span>Submit Inquiry</span>
                <ArrowRightIcon size={15} />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AuthPage({
  initialMode,
  onAuthenticated,
}: {
  initialMode: AuthMode;
  onAuthenticated: (session: Session) => void;
}) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const government = mode === "government-login";
  const registration = mode === "citizen-register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const path = registration
      ? "/auth/citizen/register"
      : government
        ? "/auth/government/login"
        : "/auth/citizen/login";
    const body = registration
      ? {
          full_name: String(form.get("fullName") ?? ""),
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
        }
      : {
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
        };

    try {
      const data = await apiFetchJson<Session>(
        path,
        undefined,
        { method: "POST", body: JSON.stringify(body) },
        "Unable to sign in.",
      );
      onAuthenticated(data);
      navigate(data.user.role === "government" ? "/government" : "/dashboard");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 animate-fade-up">
      <section className="grid overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xl lg:grid-cols-12">
        <div className="flex flex-col justify-between bg-[#071A15] bg-civic-grid p-8 text-white sm:p-10 lg:col-span-5">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-200">
              {government ? <LandmarkIcon size={13} /> : <ShieldCheckIcon size={13} />}
              TerraLedger Access
            </span>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight">
              {government
                ? "Government Official Portal"
                : registration
                  ? "Citizen Account Registration"
                  : "Citizen Property Portal"}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Role-isolated JWT authentication protects property drafting, encrypted IPFS document
              access, official approvals, and blockchain registration triggers.
            </p>

            <ul className="mt-7 space-y-3 text-xs text-emerald-100/90">
              <li className="flex items-center gap-2.5">
                <CheckCircleIcon size={15} className="text-emerald-400" />
                <span>Argon2-hashed credentials &amp; server-revoked logout</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircleIcon size={15} className="text-emerald-400" />
                <span>Encrypted AES-256-GCM deed custody on IPFS</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircleIcon size={15} className="text-emerald-400" />
                <span>Strict citizen vs. official route separation</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 rounded-2xl border border-white/15 bg-white/[0.06] p-4 text-xs leading-relaxed text-slate-300">
            <strong className="text-white">Official account policy:</strong> Government official
            accounts cannot be self-registered; they are provisioned via the backend seeding
            workflow.
          </div>
        </div>

        <div className="p-7 sm:p-12 lg:col-span-7">
          <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-100/80 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode("citizen-login");
                setError("");
              }}
              className={`rounded-xl px-4 py-2 transition ${
                !government
                  ? "bg-white text-emerald-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Citizen Portal
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("government-login");
                setError("");
              }}
              className={`rounded-xl px-4 py-2 transition ${
                government
                  ? "bg-white text-emerald-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Government Official
            </button>
          </div>

          <h2 className="mt-6 text-2xl font-extrabold text-slate-900">
            {registration
              ? "Create a citizen account"
              : government
                ? "Official sign in"
                : "Citizen sign in"}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Fields marked <span className="font-bold text-rose-600">*</span> are required.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {registration && (
              <label className="block text-sm font-semibold text-slate-800">
                Full name <span className="text-rose-600">*</span>
                <input
                  name="fullName"
                  required
                  minLength={2}
                  maxLength={120}
                  placeholder="Asha Kulkarni"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-emerald-600 focus:outline-none"
                />
                <span className="mt-1 block text-xs font-normal text-slate-500">
                  2–120 characters.
                </span>
              </label>
            )}
            <label className="block text-sm font-semibold text-slate-800">
              Email address <span className="text-rose-600">*</span>
              <input
                name="email"
                type="email"
                required
                maxLength={320}
                placeholder={government ? "official@example.com" : "citizen@example.com"}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-emerald-600 focus:outline-none"
              />
            </label>
            <label className="block text-sm font-semibold text-slate-800">
              Password <span className="text-rose-600">*</span>
              <div className="relative mt-1.5">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={registration ? 12 : 1}
                  maxLength={128}
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-11 text-sm transition focus:border-emerald-600 focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  {showPassword ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
                </button>
              </div>
              <span className="mt-1 block text-xs font-normal text-slate-500">
                {registration ? "12–128 characters." : "Enter your account password."}
              </span>
            </label>

            {error && <AlertBanner tone="error">{error}</AlertBanner>}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-900 disabled:opacity-60"
            >
              <span>{loading ? "Authenticating..." : registration ? "Create account" : "Sign in"}</span>
              {!loading && <ArrowRightIcon size={15} />}
            </button>
          </form>

          {!government && (
            <div className="mt-6 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={() => {
                  setMode(registration ? "citizen-login" : "citizen-register");
                  setError("");
                }}
                className="text-sm font-semibold text-emerald-800 transition hover:text-emerald-950 hover:underline"
              >
                {registration
                  ? "Already have an account? Sign in"
                  : "New citizen? Create an account"}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
