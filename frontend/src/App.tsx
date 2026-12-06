import { useEffect, useState } from "react";
import { apiFetchJson } from "./api";
import { Footer } from "./components/Footer";
import { ArrowRightIcon, LockIcon } from "./components/Icons";
import { Navbar } from "./components/Navbar";
import {
  CitizenDashboardPage,
  CitizenMapPage,
  DocumentsPage,
  DraftPropertiesPage,
  MarketplacePage,
  MyPropertiesPage,
  NoticesPage,
  TaxesPage,
  TransfersPage,
} from "./pages/CitizenPages";
import {
  AuditLogsPage,
  GovernmentBlockchainPage,
  GovernmentDashboardPage,
  GovernmentMapPage,
  GovernmentNoticesPage,
  GovernmentTaxesPage,
  GovernmentTransfersPage,
  ReviewApplicationsPage,
} from "./pages/GovernmentPages";
import { AboutPage, AuthPage, ContactPage, HomePage } from "./pages/PublicPages";
import { SettingsPage } from "./pages/SettingsPage";
import { navigate, useRoute } from "./navigation";
import { Link } from "./router";
import type { AuthMode, Session } from "./types";
import { VerificationPage } from "./Verification";

const SESSION_STORAGE_KEY = "land-registry-session";

function loadInitialSession(): Session | null {
  try {
    const saved = sessionStorage.getItem(SESSION_STORAGE_KEY);
    return saved ? (JSON.parse(saved) as Session) : null;
  } catch {
    return null;
  }
}

function authModeFromSearch(search: string): AuthMode {
  const mode = new URLSearchParams(search).get("mode");
  if (mode === "government") return "government-login";
  if (mode === "register") return "citizen-register";
  return "citizen-login";
}

function ProtectedNotice({
  title,
  description,
  ctaLabel,
  ctaTo,
}: {
  title: string;
  description: string;
  ctaLabel: string;
  ctaTo: string;
}) {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center animate-fade-up">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm sm:p-10">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-800 ring-1 ring-emerald-700/15">
          <LockIcon size={24} />
        </span>
        <h1 className="mt-5 text-2xl font-extrabold text-slate-900">{title}</h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{description}</p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            to={ctaTo}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-900"
          >
            <span>{ctaLabel}</span>
            <ArrowRightIcon size={15} />
          </Link>
          <Link
            to="/"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

function App() {
  const { pathname, search } = useRoute();
  const [session, setSession] = useState<Session | null>(loadInitialSession);

  function saveSession(next: Session) {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(next));
    setSession(next);
  }

  async function logout() {
    if (session) {
      await apiFetchJson("/auth/logout", session.access_token, { method: "POST" }).catch(
        () => undefined,
      );
    }
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setSession(null);
    navigate("/");
  }

  useEffect(() => {
    const onUnauthorized = () => {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      setSession(null);
      navigate("/login");
    };
    window.addEventListener("land-registry-unauthorized", onUnauthorized);
    return () => window.removeEventListener("land-registry-unauthorized", onUnauthorized);
  }, []);

  const verifyMatch = pathname.match(/^\/verify\/([A-Za-z0-9_-]+)\/?$/);

  function renderPage() {
    if (verifyMatch) {
      return <VerificationPage token={verifyMatch[1]} />;
    }
    if (pathname === "/" || pathname === "") {
      return <HomePage session={session} />;
    }
    if (pathname === "/about") {
      return <AboutPage />;
    }
    if (pathname === "/contact") {
      return <ContactPage />;
    }
    if (pathname === "/marketplace") {
      return <MarketplacePage session={session} />;
    }
    if (pathname === "/login") {
      if (session) {
        return session.user.role === "government" ? (
          <GovernmentDashboardPage session={session} />
        ) : (
          <CitizenDashboardPage session={session} />
        );
      }
      return (
        <AuthPage
          key={search}
          initialMode={authModeFromSearch(search)}
          onAuthenticated={saveSession}
        />
      );
    }

    if (!session) {
      return (
        <ProtectedNotice
          title="Sign in required"
          description="Please sign in with your citizen or government official account to access this workspace."
          ctaLabel="Go to Sign In"
          ctaTo={pathname.startsWith("/government") ? "/login?mode=government" : "/login"}
        />
      );
    }

    if (pathname === "/settings") {
      return <SettingsPage session={session} onLogout={() => void logout()} />;
    }

    if (pathname.startsWith("/government")) {
      if (session.user.role !== "government") {
        return (
          <ProtectedNotice
            title="Government official access only"
            description="This section is restricted to authorized government registry accounts."
            ctaLabel="Return to Citizen Dashboard"
            ctaTo="/dashboard"
          />
        );
      }
      if (pathname === "/government") return <GovernmentDashboardPage session={session} />;
      if (pathname === "/government/review") return <ReviewApplicationsPage token={session.access_token} />;
      if (pathname === "/government/blockchain") return <GovernmentBlockchainPage token={session.access_token} />;
      if (pathname === "/government/map") return <GovernmentMapPage token={session.access_token} />;
      if (pathname === "/government/transfers") return <GovernmentTransfersPage token={session.access_token} />;
      if (pathname === "/government/taxes") return <GovernmentTaxesPage token={session.access_token} />;
      if (pathname === "/government/notices") return <GovernmentNoticesPage token={session.access_token} />;
      if (pathname === "/government/audit") return <AuditLogsPage token={session.access_token} />;
    }

    if (session.user.role !== "citizen") {
      return (
        <ProtectedNotice
          title="Citizen workspace"
          description="You are signed in as a government official. Switch to the Official Portal to review records."
          ctaLabel="Open Official Dashboard"
          ctaTo="/government"
        />
      );
    }

    if (pathname === "/dashboard") return <CitizenDashboardPage session={session} />;
    if (pathname === "/draft-properties") return <DraftPropertiesPage token={session.access_token} />;
    if (pathname === "/properties") return <MyPropertiesPage token={session.access_token} />;
    if (pathname === "/documents") return <DocumentsPage token={session.access_token} />;
    if (pathname === "/map") return <CitizenMapPage token={session.access_token} />;
    if (pathname === "/transfers") return <TransfersPage token={session.access_token} />;
    if (pathname === "/taxes") return <TaxesPage token={session.access_token} />;
    if (pathname === "/notices") return <NoticesPage token={session.access_token} />;

    return (
      <ProtectedNotice
        title="Page not found"
        description="The requested registry page does not exist."
        ctaLabel="Back to Home"
        ctaTo="/"
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f6f7f4] bg-canvas-accent text-slate-900">
      <Navbar pathname={pathname} session={session} onLogout={() => void logout()} />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
    </div>
  );
}

export default App;
