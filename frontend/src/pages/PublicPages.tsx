import { useState } from "react";
import type { FormEvent } from "react";
import { apiFetchJson } from "../api";
import { FAQS, PLATFORM_STATS, PROPERTY_IMAGES, SHOWCASE_MARKETPLACE_LISTINGS } from "../data/sampleData";
import { navigate } from "../navigation";
import { Link } from "../router";
import type { AuthMode, Session } from "../types";

export function HomePage({ session }: { session: Session | null }) {
  const [verifyToken, setVerifyToken] = useState("");

  function handleQuickVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = verifyToken.trim();
    if (!cleaned) return;
    window.location.href = `/verify/${encodeURIComponent(cleaned)}`;
  }

  return (
    <div>
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-emerald-300">
              Smart Contracts · AES-256-GCM IPFS · PostGIS
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Transparent land registration, engineered for trust.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Manage draft properties, validate parcel boundaries against PostGIS spatial records,
              store encrypted title deeds on IPFS, and anchor official registrations on-chain
              without exposing private personal data.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {session ? (
                <Link
                  to={session.user.role === "government" ? "/government" : "/dashboard"}
                  className="rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-emerald-500"
                >
                  Open {session.user.role === "government" ? "Official" : "Citizen"} Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-emerald-500"
                  >
                    Citizen Sign In
                  </Link>
                  <Link
                    to="/login?mode=register"
                    className="rounded-xl border border-slate-700 bg-slate-900 px-6 py-3.5 text-sm font-bold text-slate-100 transition hover:bg-slate-800"
                  >
                    Create Citizen Account
                  </Link>
                </>
              )}
              <Link
                to="/marketplace"
                className="rounded-xl border border-emerald-400/40 px-6 py-3.5 text-sm font-bold text-emerald-200 transition hover:bg-emerald-950"
              >
                Explore Marketplace
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl">
              <img
                src={PROPERTY_IMAGES.residential}
                alt="Verified residential property illustration"
                className="h-56 w-full object-cover"
              />
              <div className="p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Instant Title Verification
                </p>
                <h2 className="mt-1 text-lg font-bold text-white">
                  Verify a property using its QR token
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Enter a public verification token to inspect registration and blockchain status.
                </p>
                <form onSubmit={handleQuickVerify} className="mt-4 flex gap-2">
                  <input
                    value={verifyToken}
                    onChange={(event) => setVerifyToken(event.target.value)}
                    placeholder="Paste verification token..."
                    aria-label="Property verification token"
                    className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-500"
                  >
                    Verify
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLATFORM_STATS.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                {stat.label}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">{stat.value}</p>
              <p className="mt-1 text-xs text-slate-500">{stat.note}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
              How It Works
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
              Four-stage land registration pipeline
            </h2>
          </div>
          <Link to="/about" className="text-sm font-bold text-emerald-700 hover:underline">
            Read full architecture →
          </Link>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "01",
              title: "Draft Property & GIS Map",
              body: "Create a draft parcel record and trace its polygon boundary. PostGIS checks for spatial overlaps in UTM coordinates.",
            },
            {
              step: "02",
              title: "Encrypted IPFS Upload",
              body: "Upload PDF, JPEG, or PNG deeds. Files are AES-256-GCM encrypted before reaching Kubo IPFS; only hashes are saved.",
            },
            {
              step: "03",
              title: "Government Review",
              body: "Authorized officials inspect decrypted documents, review spatial boundaries, and record an audited decision.",
            },
            {
              step: "04",
              title: "On-Chain & QR Title",
              body: "Approved applications are registered on PropertyRegistry.sol with opaque references and receive a public QR link.",
            },
          ].map((item) => (
            <article
              key={item.step}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-sm font-extrabold text-emerald-800">
                {item.step}
              </span>
              <h3 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
              Featured Properties
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
              Marketplace showcase
            </h2>
          </div>
          <Link to="/marketplace" className="text-sm font-bold text-emerald-700 hover:underline">
            Browse all properties →
          </Link>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {SHOWCASE_MARKETPLACE_LISTINGS.map((listing) => (
            <article
              key={listing.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative h-44 overflow-hidden bg-slate-100">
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
                <h3 className="mt-1 text-base font-bold text-slate-900">{listing.property_title}</h3>
                <p className="mt-1 text-xs text-slate-500">{listing.address}</p>
                <p className="mt-3 text-lg font-extrabold text-slate-900">
                  ₹{listing.asking_price.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-xs text-slate-500">{listing.area_sq_meters} m² · {listing.parcel_code}</p>
                <Link
                  to="/marketplace"
                  className="mt-4 inline-flex items-center justify-center rounded-xl border border-emerald-700 px-3 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-50"
                >
                  View in Marketplace
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl bg-emerald-900 p-8 text-white sm:p-12">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-200">
          About TerraLedger
        </p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
          Privacy-preserving land governance combining PostGIS, IPFS, and Solidity
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-emerald-100 sm:text-base">
          Traditional land registries struggle with opaque paperwork, boundary overlaps, and
          document tampering. TerraLedger separates private personal records from public
          verification proofs so citizens retain confidentiality while title status remains
          independently auditable.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {[
          {
            title: "Modular FastAPI + PostGIS",
            body: "PostgreSQL with PostGIS serves as the authoritative system of record for users, applications, tax records, notices, audit logs, and spatial parcel polygons.",
          },
          {
            title: "AES-256-GCM + IPFS Kubo",
            body: "Supporting deeds are validated by file signature, encrypted on the server using AES-256-GCM before upload, and verified via SHA-256 on every download.",
          },
          {
            title: "Hardhat & PropertyRegistry.sol",
            body: "Only officially approved applications with documents can be anchored on-chain using domain-separated opaque references—never names, emails, or raw files.",
          },
        ].map((card) => (
          <article key={card.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">{card.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{card.body}</p>
          </article>
        ))}
      </div>

      <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="text-2xl font-bold text-slate-900">Trust & workflow guarantees</h2>
        <ul className="mt-4 grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
          <li className="rounded-xl bg-slate-50 p-4">
            <strong>Approval before blockchain:</strong> Only officially approved properties with
            supporting documents can be submitted to the smart contract.
          </li>
          <li className="rounded-xl bg-slate-50 p-4">
            <strong>Real transaction receipts:</strong> Ownership and registration status update in
            PostgreSQL only after a confirmed mined receipt.
          </li>
          <li className="rounded-xl bg-slate-50 p-4">
            <strong>UTM overlap protection:</strong> Shared edges (≤ 0.01 m²) are allowed while
            overlapping parcel areas are rejected automatically.
          </li>
          <li className="rounded-xl bg-slate-50 p-4">
            <strong>Safe public QR codes:</strong> Public QR verification exposes registration &
            transaction state while omitting owner identity and documents.
          </li>
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold text-slate-900">Frequently asked questions</h2>
        <div className="mt-4 space-y-3">
          {FAQS.map((faq) => (
            <details
              key={faq.question}
              className="rounded-2xl border border-slate-200 bg-white p-5 open:ring-1 open:ring-emerald-200"
            >
              <summary className="cursor-pointer font-bold text-slate-900">{faq.question}</summary>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{faq.answer}</p>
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
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
              Registry Support
            </p>
            <h1 className="mt-2 text-3xl font-extrabold text-slate-900">Contact & Helpdesk</h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Reach out to the District Land Registration Helpdesk for parcel boundary questions,
              document encryption troubleshooting, or transfer verification assistance.
            </p>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs text-sm">
            <div>
              <p className="font-bold text-slate-900">Central Registry Office</p>
              <p className="mt-1 text-slate-600">
                Civic Revenue Complex, Plot 14, Shivajinagar, Pune 411005
              </p>
            </div>
            <div>
              <p className="font-bold text-slate-900">Support Hours</p>
              <p className="mt-1 text-slate-600">Monday – Friday, 09:30 AM – 05:30 PM IST</p>
            </div>
            <div>
              <p className="font-bold text-slate-900">Helpdesk Channels</p>
              <p className="mt-1 text-slate-600">helpdesk@terraledger.example · +91 20 5550 0148</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="text-xl font-bold text-slate-900">Send an inquiry</h2>
            <p className="mt-1 text-xs text-slate-500">
              Demo helpdesk form (preview confirmation only; no external email is dispatched).
            </p>
            {submitted && (
              <div
                role="status"
                className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
              >
                <p className="font-bold">Inquiry recorded for {submitted.name}</p>
                <p className="mt-1">
                  Topic: {submitted.topic} · Reply email: {submitted.email}
                </p>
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
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </label>
                <label className="block text-sm font-semibold text-slate-800">
                  Email address <span className="text-rose-600">*</span>
                  <input
                    name="email"
                    type="email"
                    required
                    placeholder="asha@example.com"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </label>
              </div>
              <label className="block text-sm font-semibold text-slate-800">
                Topic <span className="text-rose-600">*</span>
                <select
                  name="topic"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                >
                  <option value="Property Registration">Property Registration & Drafts</option>
                  <option value="GIS Parcel Boundary">GIS Parcel Boundary & Overlaps</option>
                  <option value="IPFS Document Verification">IPFS Document Verification</option>
                  <option value="Ownership Transfer">Ownership Transfer & Taxes</option>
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
                  className="mt-1.5 w-full rounded-xl border border-slate-300 p-3.5 text-sm"
                />
              </label>
              <button
                type="submit"
                className="rounded-xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-800"
              >
                Submit Inquiry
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
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <section className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl md:grid-cols-2">
        <div className="flex flex-col justify-between bg-emerald-900 p-8 text-white sm:p-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-200">
              TerraLedger Access
            </p>
            <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">
              {government
                ? "Government Official Portal"
                : registration
                  ? "Citizen Account Registration"
                  : "Citizen Property Portal"}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-emerald-100">
              Role-isolated JWT authentication protects property drafting, encrypted IPFS document
              access, official approvals, and blockchain registration triggers.
            </p>
          </div>
          <div className="mt-8 rounded-2xl border border-emerald-700/60 bg-emerald-950/50 p-4 text-xs text-emerald-100">
            Government official accounts cannot be self-registered; they are provisioned via the
            backend seeding workflow.
          </div>
        </div>

        <div className="p-7 sm:p-12">
          <div className="mb-6 flex flex-wrap gap-2 text-sm font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode("citizen-login");
                setError("");
              }}
              className={`rounded-full px-4 py-2 transition ${
                !government ? "bg-emerald-100 text-emerald-900" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Citizen
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("government-login");
                setError("");
              }}
              className={`rounded-full px-4 py-2 transition ${
                government ? "bg-emerald-100 text-emerald-900" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Government Official
            </button>
          </div>

          <h2 className="text-2xl font-bold text-slate-900">
            {registration
              ? "Create a citizen account"
              : government
                ? "Official sign in"
                : "Citizen sign in"}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Fields marked <span className="font-bold text-rose-600">*</span> are required.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {registration && (
              <label className="block text-sm font-semibold text-slate-800">
                Full name <span className="text-rose-600">*</span>
                <input
                  name="fullName"
                  required
                  minLength={2}
                  maxLength={120}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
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
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block text-sm font-semibold text-slate-800">
              Password <span className="text-rose-600">*</span>
              <input
                name="password"
                type="password"
                required
                minLength={registration ? 12 : 1}
                maxLength={128}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
              <span className="mt-1 block text-xs font-normal text-slate-500">
                {registration ? "12–128 characters." : "Enter your account password."}
              </span>
            </label>
            {error && (
              <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
            >
              {loading ? "Please wait..." : registration ? "Create account" : "Sign in"}
            </button>
          </form>

          {!government && (
            <button
              type="button"
              onClick={() => {
                setMode(registration ? "citizen-login" : "citizen-register");
                setError("");
              }}
              className="mt-5 text-sm font-semibold text-emerald-800 underline"
            >
              {registration
                ? "Already have an account? Sign in"
                : "New citizen? Create an account"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
