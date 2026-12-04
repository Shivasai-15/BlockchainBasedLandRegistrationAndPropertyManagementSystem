export const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api/v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function responseError(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail)) {
      const messages = body.detail.flatMap((item) => {
        if (!isRecord(item) || typeof item.msg !== "string") return [];
        const location = Array.isArray(item.loc)
          ? item.loc.filter(
              (part): part is string | number =>
                (typeof part === "string" || typeof part === "number") &&
                !["body", "query", "path"].includes(String(part)),
            )
          : [];
        const field = location.join(".");
        return [field ? `${field}: ${item.msg}` : item.msg];
      });
      if (messages.length > 0) return messages.join("; ");
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export async function apiFetchJson<T>(
  path: string,
  token?: string,
  init: RequestInit = {},
  fallbackError = "Unable to complete request.",
): Promise<T> {
  const headers = new Headers(init.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`${apiBaseUrl}${path}`, { ...init, headers });
  if (response.status === 401 && token) {
    window.dispatchEvent(new Event("land-registry-unauthorized"));
  }
  if (!response.ok) {
    throw new Error(await responseError(response, fallbackError));
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
