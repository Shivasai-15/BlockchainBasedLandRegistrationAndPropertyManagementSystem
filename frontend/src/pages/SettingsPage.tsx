import { useEffect, useState } from "react";
import { apiFetchJson } from "../api";
import { LogOutIcon, SettingsIcon, ShieldCheckIcon, UserCheckIcon } from "../components/Icons";
import { AlertBanner, CopyValueButton, PageHeader } from "../components/UI";
import {
  DEFAULT_PREFS,
  loadUserPreferences,
  PREFS_STORAGE_KEY,
} from "../preferences";
import type { Session, User, UserPreferences } from "../types";

export function SettingsPage({
  session,
  onLogout,
}: {
  session: Session;
  onLogout: () => void;
}) {
  const [profile, setProfile] = useState<User>(session.user);
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadUserPreferences());
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void apiFetchJson<User>("/auth/me", session.access_token)
      .then((user) => setProfile(user))
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : "Unable to verify active session."),
      );
  }, [session.access_token]);

  function savePreferences(next: UserPreferences) {
    setPrefs(next);
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
      setStatusMessage("Display preferences saved locally in this browser.");
    } catch {
      setPrefs(DEFAULT_PREFS);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Account"
        title="User Settings"
        description="Inspect your verified account profile, active JWT session, and browser display preferences."
      />

      {statusMessage && <AlertBanner tone="success">{statusMessage}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-800">
              <UserCheckIcon size={17} />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Account Profile</h2>
              <p className="text-xs text-slate-500">
                Verified via <code>/api/v1/auth/me</code>
              </p>
            </div>
          </div>

          <dl className="mt-5 space-y-4 text-sm">
            <div>
              <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Full Name
              </dt>
              <dd className="mt-1 font-semibold text-slate-900">{profile.full_name}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Email Address
              </dt>
              <dd className="mt-1 font-semibold text-slate-900">{profile.email}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Portal Role
              </dt>
              <dd className="mt-1.5 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase text-emerald-800 ring-1 ring-emerald-700/15">
                {profile.role}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Account ID
              </dt>
              <dd className="mt-1.5 flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200/70">
                <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-600">
                  {profile.id}
                </span>
                <CopyValueButton value={profile.id} label="ID" />
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-800">
              <SettingsIcon size={17} />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Workspace Preferences</h2>
              <p className="text-xs text-slate-500">Stored locally in your browser</p>
            </div>
          </div>

          <div className="mt-5 space-y-4 text-sm">
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200/70 bg-slate-50/75 p-4 transition hover:border-slate-300">
              <span>
                <span className="block font-semibold text-slate-900">Compact property cards</span>
                <span className="text-xs text-slate-500">Show denser card spacing in My Properties</span>
              </span>
              <input
                type="checkbox"
                checked={prefs.compactCards}
                onChange={(event) =>
                  savePreferences({ ...prefs, compactCards: event.target.checked })
                }
                className="h-4 w-4 accent-emerald-700"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200/70 bg-slate-50/75 p-4 transition hover:border-slate-300">
              <span>
                <span className="block font-semibold text-slate-900">Notice &amp; tax reminders</span>
                <span className="text-xs text-slate-500">Highlight unpaid taxes on dashboard</span>
              </span>
              <input
                type="checkbox"
                checked={prefs.emailAlerts}
                onChange={(event) =>
                  savePreferences({ ...prefs, emailAlerts: event.target.checked })
                }
                className="h-4 w-4 accent-emerald-700"
              />
            </label>

            <label className="block">
              <span className="font-semibold text-slate-900">Preferred currency display</span>
              <select
                value={prefs.currencyDisplay}
                onChange={(event) =>
                  savePreferences({
                    ...prefs,
                    currencyDisplay: event.target.value as UserPreferences["currencyDisplay"],
                  })
                }
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
              </select>
            </label>
          </div>
        </section>
      </div>

      <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-700">
            <ShieldCheckIcon size={18} />
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900">Session Security</h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Logging out revokes your current JWT token server-side via{" "}
              <code>/api/v1/auth/logout</code>.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
        >
          <LogOutIcon size={15} />
          <span>Revoke token &amp; log out</span>
        </button>
      </section>
    </div>
  );
}
