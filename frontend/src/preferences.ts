import type { UserPreferences } from "./types";

export const PREFS_STORAGE_KEY = "terraledger-user-preferences";

export const DEFAULT_PREFS: UserPreferences = {
  compactCards: false,
  emailAlerts: true,
  mapDefaultStyle: "street",
  currencyDisplay: "INR",
};

export function loadUserPreferences(): UserPreferences {
  try {
    const saved = localStorage.getItem(PREFS_STORAGE_KEY);
    return saved
      ? { ...DEFAULT_PREFS, ...(JSON.parse(saved) as Partial<UserPreferences>) }
      : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

export function formatCurrencyAmount(amount: number, currency?: UserPreferences["currencyDisplay"]): string {
  const activeCurrency = currency ?? loadUserPreferences().currencyDisplay;
  if (activeCurrency === "USD") {
    return `$${amount.toLocaleString("en-US")}`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}
