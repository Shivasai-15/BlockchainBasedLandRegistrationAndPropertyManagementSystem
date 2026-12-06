import { Link } from "../router";
import { BrandMarkIcon, LockIcon, MapPinIcon, ShieldCheckIcon } from "./Icons";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-emerald-950/30 bg-[#071A15] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30">
                <BrandMarkIcon size={19} />
              </span>
              <div>
                <span className="block text-base font-extrabold tracking-tight text-white">
                  TerraLedger
                </span>
                <span className="block text-[11px] font-medium text-emerald-300/80">
                  Blockchain Land Registry &amp; GIS
                </span>
              </div>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
              Tamper-evident land registration combining PostgreSQL/PostGIS spatial boundaries,
              AES-256-GCM encrypted IPFS document custody, Ethereum smart-contract commitments, and
              privacy-safe QR verification.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-emerald-200">
                <LockIcon size={12} /> AES-256-GCM + IPFS
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-emerald-200">
                <MapPinIcon size={12} /> PostGIS UTM
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-emerald-200">
                <ShieldCheckIcon size={12} /> Solidity Registry
              </span>
            </div>
          </div>

          <div className="md:col-span-3 md:col-start-7">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="text-slate-300 transition hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-slate-300 transition hover:text-white">
                  Architecture &amp; FAQ
                </Link>
              </li>
              <li>
                <Link to="/marketplace" className="text-slate-300 transition hover:text-white">
                  Property Marketplace
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-slate-300 transition hover:text-white">
                  Contact &amp; Helpdesk
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
              Access Portals
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/login" className="text-slate-300 transition hover:text-white">
                  Citizen Sign In
                </Link>
              </li>
              <li>
                <Link
                  to="/login?mode=register"
                  className="text-slate-300 transition hover:text-white"
                >
                  Citizen Registration
                </Link>
              </li>
              <li>
                <Link
                  to="/login?mode=government"
                  className="text-slate-300 transition hover:text-white"
                >
                  Government Official Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400">
          <p>TerraLedger · Smart Contracts, Encrypted IPFS &amp; PostGIS Land Management System</p>
          <p className="text-slate-500">Privacy-first public verification · Zero PII on-chain</p>
        </div>
      </div>
    </footer>
  );
}
