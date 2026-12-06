import { useState } from "react";
import type { ReactNode } from "react";
import { Link } from "../router";
import type { Session } from "../types";
import {
  ArrowLeftRightIcon,
  BellIcon,
  BrandMarkIcon,
  BuildingIcon,
  CloseIcon,
  CoinsIcon,
  CompassIcon,
  FileTextIcon,
  HistoryIcon,
  LandmarkIcon,
  LayersIcon,
  LogOutIcon,
  MapPinIcon,
  MenuIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UserCheckIcon,
} from "./Icons";

type NavItem = { label: string; to: string; icon?: ReactNode };

const PUBLIC_LINKS: NavItem[] = [
  { label: "Home", to: "/" },
  { label: "About", to: "/about" },
  { label: "Marketplace", to: "/marketplace" },
  { label: "Contact", to: "/contact" },
];

const CITIZEN_LINKS: NavItem[] = [
  { label: "Dashboard", to: "/dashboard", icon: <CompassIcon size={14} /> },
  { label: "Draft Property", to: "/draft-properties", icon: <LayersIcon size={14} /> },
  { label: "My Properties", to: "/properties", icon: <BuildingIcon size={14} /> },
  { label: "Documents", to: "/documents", icon: <FileTextIcon size={14} /> },
  { label: "GIS Map", to: "/map", icon: <MapPinIcon size={14} /> },
  { label: "Marketplace", to: "/marketplace", icon: <LandmarkIcon size={14} /> },
  { label: "Transfers", to: "/transfers", icon: <ArrowLeftRightIcon size={14} /> },
  { label: "Taxes", to: "/taxes", icon: <CoinsIcon size={14} /> },
  { label: "Notices", to: "/notices", icon: <BellIcon size={14} /> },
];

const GOVERNMENT_LINKS: NavItem[] = [
  { label: "Dashboard", to: "/government", icon: <CompassIcon size={14} /> },
  { label: "Review Queue", to: "/government/review", icon: <UserCheckIcon size={14} /> },
  { label: "Blockchain", to: "/government/blockchain", icon: <ShieldCheckIcon size={14} /> },
  { label: "GIS Inventory", to: "/government/map", icon: <MapPinIcon size={14} /> },
  { label: "Transfers", to: "/government/transfers", icon: <ArrowLeftRightIcon size={14} /> },
  { label: "Taxes", to: "/government/taxes", icon: <CoinsIcon size={14} /> },
  { label: "Notices", to: "/government/notices", icon: <BellIcon size={14} /> },
  { label: "Audit Logs", to: "/government/audit", icon: <HistoryIcon size={14} /> },
];

function userInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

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
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-7">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="group flex items-center gap-3 text-slate-900 no-underline"
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-700 text-emerald-100 shadow-sm ring-1 ring-emerald-950/20 transition-transform duration-200 group-hover:scale-105">
              <BrandMarkIcon size={20} />
            </span>
            <span>
              <span className="block font-display text-base font-extrabold tracking-tight text-slate-900">
                TerraLedger
              </span>
              <span className="block text-[11px] font-medium tracking-wide text-slate-500">
                Blockchain Land Registry
              </span>
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {PUBLIC_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  isActive(item.to)
                    ? "bg-emerald-950/6 text-emerald-900 ring-1 ring-emerald-800/15"
                    : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-2.5 md:flex">
          {session ? (
            <>
              <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/80 py-1.5 pl-2 pr-3.5">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-800 text-xs font-bold text-white">
                  {userInitials(session.user.full_name)}
                </span>
                <div className="leading-tight">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    {session.user.role === "government" ? "Official Portal" : "Citizen Portal"}
                  </p>
                  <p className="max-w-36 truncate text-xs font-bold text-slate-800">
                    {session.user.full_name}
                  </p>
                </div>
              </div>
              <Link
                to="/settings"
                aria-label="Account Settings"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  isActive("/settings")
                    ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <SettingsIcon size={15} />
                <span>Settings</span>
              </Link>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-slate-800"
              >
                <LogOutIcon size={14} />
                <span>Log out</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login?mode=government"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <LandmarkIcon size={15} className="text-emerald-700" />
                <span>Official Portal</span>
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900"
              >
                <span>Citizen Sign In</span>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 md:hidden"
        >
          {mobileOpen ? <CloseIcon size={18} /> : <MenuIcon size={18} />}
          <span>{mobileOpen ? "Close" : "Menu"}</span>
        </button>
      </div>

      {session && (
        <div className="hidden border-t border-slate-200/70 bg-slate-50/75 md:block">
          <nav
            aria-label="Portal workspace navigation"
            className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8"
          >
            {portalLinks.map((item) => {
              const active =
                item.to === "/government"
                  ? pathname === "/government"
                  : isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold tracking-wide transition ${
                    active
                      ? "bg-emerald-800 text-white shadow-xs"
                      : "text-slate-600 hover:bg-white hover:text-slate-900 hover:ring-1 hover:ring-slate-200"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      )}

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg md:hidden">
          <div className="space-y-1">
            <p className="px-2.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Platform
            </p>
            {PUBLIC_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`block rounded-xl px-3 py-2.5 text-sm font-semibold ${
                  isActive(item.to)
                    ? "bg-emerald-50 text-emerald-900"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>

          {session ? (
            <div className="mt-4 space-y-1 border-t border-slate-100 pt-4">
              <p className="px-2.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                {session.user.role === "government" ? "Official Workspace" : "Citizen Workspace"}
              </p>
              {portalLinks.map((item) => {
                const active =
                  item.to === "/government"
                    ? pathname === "/government"
                    : isActive(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                      active
                        ? "bg-emerald-800 text-white"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              <Link
                to="/settings"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                  isActive("/settings")
                    ? "bg-emerald-800 text-white"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <SettingsIcon size={15} />
                <span>Settings</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLogout();
                }}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 py-2.5 text-sm font-bold text-white"
              >
                <LogOutIcon size={15} />
                <span>Log out ({session.user.full_name})</span>
              </button>
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-2.5 border-t border-slate-100 pt-4">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-emerald-800 px-4 py-2.5 text-center text-sm font-bold text-white"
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
