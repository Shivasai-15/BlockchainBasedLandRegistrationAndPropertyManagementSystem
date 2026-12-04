import { useState } from "react";
import { Link } from "../router";
import type { Session } from "../types";

type NavItem = { label: string; to: string };

const PUBLIC_LINKS: NavItem[] = [
  { label: "Home", to: "/" },
  { label: "About", to: "/about" },
  { label: "Marketplace", to: "/marketplace" },
  { label: "Contact", to: "/contact" },
];

const CITIZEN_LINKS: NavItem[] = [
  { label: "Dashboard", to: "/dashboard" },
  { label: "Draft Property", to: "/draft-properties" },
  { label: "My Properties", to: "/properties" },
  { label: "Documents", to: "/documents" },
  { label: "GIS Map", to: "/map" },
  { label: "Marketplace", to: "/marketplace" },
  { label: "Transfers", to: "/transfers" },
  { label: "Taxes", to: "/taxes" },
  { label: "Notices", to: "/notices" },
  { label: "Settings", to: "/settings" },
];

const GOVERNMENT_LINKS: NavItem[] = [
  { label: "Dashboard", to: "/government" },
  { label: "Review Queue", to: "/government/review" },
  { label: "Blockchain", to: "/government/blockchain" },
  { label: "GIS Inventory", to: "/government/map" },
  { label: "Transfers", to: "/government/transfers" },
  { label: "Taxes", to: "/government/taxes" },
  { label: "Notices", to: "/government/notices" },
  { label: "Audit Logs", to: "/government/audit" },
  { label: "Settings", to: "/settings" },
];

export function Navbar({
  pathname,
  session,
  onLogout,
}: {
  pathname: string;
  session: Session | null;
  onLogout: () => void;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (to: string) =>
    to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);

  const portalLinks = session
    ? session.user.role === "government"
      ? GOVERNMENT_LINKS
      : CITIZEN_LINKS
    : [];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 text-slate-900 no-underline"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-700 text-sm font-extrabold text-white shadow-sm">
              TL
            </span>
            <span>
              <span className="block text-base font-extrabold tracking-tight text-slate-900">
                TerraLedger
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                Blockchain Land Registry
              </span>
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {PUBLIC_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  isActive(item.to)
                    ? "bg-emerald-50 text-emerald-800"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {session ? (
            <>
              <div className="text-right">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  {session.user.role === "government" ? "Official Portal" : "Citizen Portal"}
                </p>
                <p className="text-sm font-semibold text-slate-800">{session.user.full_name}</p>
              </div>
              <Link
                to="/settings"
                className={`rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                  isActive("/settings")
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                Settings
              </Link>
              <button
                type="button"
                onClick={onLogout}
                className="rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login?mode=government"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Official Portal
              </Link>
              <Link
                to="/login"
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800"
              >
                Citizen Sign In
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 md:hidden"
        >
          {mobileOpen ? "Close" : "Menu"}
        </button>
      </div>

      {session && (
        <div className="hidden border-t border-slate-100 bg-slate-50/90 md:block">
          <nav
            aria-label="Portal workspace navigation"
            className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8"
          >
            {portalLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold tracking-wide transition ${
                  isActive(item.to)
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "text-slate-600 hover:bg-white hover:text-slate-900"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="space-y-1">
            <p className="px-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              Explore
            </p>
            {PUBLIC_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`block rounded-lg px-3 py-2 text-sm font-semibold ${
                  isActive(item.to) ? "bg-emerald-50 text-emerald-800" : "text-slate-700"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>

          {session ? (
            <div className="mt-4 space-y-1 border-t border-slate-100 pt-4">
              <p className="px-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
                {session.user.role === "government" ? "Official Workspace" : "Citizen Workspace"}
              </p>
              {portalLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`block rounded-lg px-3 py-2 text-sm font-semibold ${
                    isActive(item.to) ? "bg-emerald-700 text-white" : "text-slate-700"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLogout();
                }}
                className="mt-3 w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
              >
                Log out ({session.user.full_name})
              </button>
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-emerald-700 px-4 py-2.5 text-center text-sm font-bold text-white"
              >
                Citizen Sign In / Register
              </Link>
              <Link
                to="/login?mode=government"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-center text-sm font-semibold text-slate-700"
              >
                Government Official Sign In
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
