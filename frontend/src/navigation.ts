import { useEffect, useState } from "react";

export function navigate(to: string) {
  if (window.location.pathname + window.location.search === to) {
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  window.history.pushState({}, "", to);
  window.dispatchEvent(new Event("land-registry-navigate"));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

export function useRoute() {
  const [locationState, setLocationState] = useState(() => ({
    pathname: window.location.pathname || "/",
    search: window.location.search || "",
  }));

  useEffect(() => {
    const sync = () => {
      setLocationState({
        pathname: window.location.pathname || "/",
        search: window.location.search || "",
      });
    };
    window.addEventListener("popstate", sync);
    window.addEventListener("land-registry-navigate", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("land-registry-navigate", sync);
    };
  }, []);

  return locationState;
}
