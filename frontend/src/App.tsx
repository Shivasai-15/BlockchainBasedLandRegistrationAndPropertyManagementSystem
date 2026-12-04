import { useEffect, useState } from "react";
import { apiFetchJson } from "./api";
import { Footer } from "./components/Footer";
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
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs">
        <h1 className="text-2xl font-extrabold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm text-slate-600">{description}</p>
        <Link
          to={ctaTo}
          className="mt-6 inline-block rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white"
        >
          {ctaLabel}
        </Link>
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
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar pathname={pathname} session={session} onLogout={() => void logout()} />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
    </div>
  );
}

export default App;
