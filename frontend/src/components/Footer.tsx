import { Link } from "../router";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-600 text-xs font-extrabold text-white">
              TL
            </span>
            <span className="text-lg font-extrabold text-white">TerraLedger Land Registry</span>
          </div>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
            Blockchain-backed land registration, encrypted IPFS document custody, PostGIS spatial
            boundary validation, and privacy-safe public QR verification.
          </p>
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Platform</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/" className="hover:text-white">Home</Link></li>
            <li><Link to="/about" className="hover:text-white">About Architecture</Link></li>
            <li><Link to="/marketplace" className="hover:text-white">Marketplace</Link></li>
            <li><Link to="/contact" className="hover:text-white">Contact & Helpdesk</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Portals</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/login" className="hover:text-white">Citizen Sign In</Link></li>
            <li><Link to="/login?mode=register" className="hover:text-white">Citizen Registration</Link></li>
            <li><Link to="/login?mode=government" className="hover:text-white">Government Official Portal</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800 px-4 py-4 text-center text-xs text-slate-500">
        TerraLedger · Smart Contracts, IPFS & PostGIS Land Management System
      </div>
    </footer>
  );
}
