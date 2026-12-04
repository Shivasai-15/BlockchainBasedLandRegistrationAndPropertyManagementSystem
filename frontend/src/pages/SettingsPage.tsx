import { useEffect, useState } from "react";
import { apiFetchJson } from "../api";
import type { Session, User, UserPreferences } from "../types";

const PREFS_STORAGE_KEY = "terraledger-user-preferences";

const DEFAULT_PREFS: UserPreferences = {
  compactCards: false,
  emailAlerts: true,
  mapDefaultStyle: "street",
  currencyDisplay: "INR",
};

export function SettingsPage({
  session,
  onLogout,
}: {
  session: Session;
  onLogout: () => void;
}) {
  const [profile, setProfile] = useState<User>(session.user);
  const [prefs, setPrefs] = useState<UserPreferences>(() => {
    try {
      const saved = localStorage.getItem(PREFS_STORAGE_KEY);
      return saved ? { ...DEFAULT_PREFS, ...(JSON.parse(saved) as Partial<UserPreferences>) } : DEFAULT_PREFS;
    } catch {
      return DEFAULT_PREFS;
    }
  });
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
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
    setStatusMessage("Display preferences saved locally in this browser.");
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Account</p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">User Settings</h1>
        <p className="mt-2 text-sm text-slate-600">
          Inspect your verified account profile, active JWT session, and browser display preferences.
        </p>
      </div>

      {statusMessage && (
        <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
          {statusMessage}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">Account Profile</h2>
          <p className="mt-1 text-xs text-slate-500">
            Fetched from <code>/api/v1/auth/me</code>.
          </p>
          <dl className="mt-5 space-y-4 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Full Name
              </dt>
              <dd className="mt-1 font-semibold text-slate-900">{profile.full_name}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Email Address
              </dt>
              <dd className="mt-1 font-semibold text-slate-900">{profile.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Portal Role
              </dt>
              <dd className="mt-1 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase text-emerald-800">
                {profile.role}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Account ID
              </dt>
              <dd className="mt-1 break-all font-mono text-xs text-slate-600">{profile.id}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">Workspace Preferences</h2>
          <p className="mt-1 text-xs text-slate-500">
            Stored locally in your browser for convenience.
          </p>
          <div className="mt-5 space-y-4 text-sm">
            <label className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 p-3.5">
              <span>
                <span className="block font-semibold text-slate-900">Compact property cards</span>
                <span className="text-xs text-slate-500">Show denser grid spacing in lists</span>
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

            <label className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 p-3.5">
              <span>
                <span className="block font-semibold text-slate-900">Notice & tax reminders</span>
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
                className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
              </select>
            </label>
          </div>
        </section>
      </div>

      <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-900">Session Security</h2>
          <p className="mt-1 text-sm text-slate-600">
            Logging out revokes your current JWT token server-side via <code>/api/v1/auth/logout</code>.
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
        >
          Revoke token & log out
        </button>
      </section>
    </div>
  );
}
