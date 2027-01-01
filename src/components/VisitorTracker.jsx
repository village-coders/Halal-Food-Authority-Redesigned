import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

const VISITOR_STORAGE_KEY = "hfa_visitor_id";
const HEARTBEAT_INTERVAL_MS = 30 * 1000; // 30s active ping

function getOrCreateVisitorId() {
  try {
    let id = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (!id || !/^[a-zA-Z0-9_-]{8,80}$/.test(id)) {
      id =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
      localStorage.setItem(VISITOR_STORAGE_KEY, id);
    }
    return id;
  } catch {
    return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
  }
}

function isAdminPath(pathname) {
  return /^(\/[a-z]{2})?\/admin(\/|$)/i.test(pathname || "");
}

function sendTrack(payload, useBeacon = false) {
  const body = JSON.stringify(payload);
  if (useBeacon && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    try {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/analytics/track", blob);
      return;
    } catch {
      // Fall back to keepalive fetch
    }
  }

  fetch("/api/analytics/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: useBeacon,
  }).catch(() => {
    // Analytics must never interrupt browsing
  });
}

export default function VisitorTracker() {
  const location = useLocation();
  const visitorIdRef = useRef("");
  const currentPathRef = useRef(location.pathname);

  useEffect(() => {
    currentPathRef.current = location.pathname;
  }, [location.pathname]);

  // Send pageview on route change (skip /admin)
  useEffect(() => {
    if (isAdminPath(location.pathname)) return;
    if (!visitorIdRef.current) {
      visitorIdRef.current = getOrCreateVisitorId();
    }

    const langSegment = location.pathname.split("/")[1];
    const language = /^[a-z]{2}$/i.test(langSegment) ? langSegment.toLowerCase() : "en";

    sendTrack({
      visitorId: visitorIdRef.current,
      path: location.pathname,
      eventType: "pageview",
      language,
      referrer: typeof document !== "undefined" ? document.referrer : "",
    });
  }, [location.pathname]);

  // Heartbeat while visible + leave beacon on tab close
  useEffect(() => {
    if (!visitorIdRef.current) {
      visitorIdRef.current = getOrCreateVisitorId();
    }

    const timer = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (isAdminPath(currentPathRef.current)) return;
      sendTrack({
        visitorId: visitorIdRef.current,
        path: currentPathRef.current,
        eventType: "heartbeat",
      });
    }, HEARTBEAT_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && !isAdminPath(currentPathRef.current)) {
        sendTrack({
          visitorId: visitorIdRef.current,
          path: currentPathRef.current,
          eventType: "heartbeat",
        });
      }
    };

    const handlePageHide = () => {
      if (isAdminPath(currentPathRef.current)) return;
      sendTrack(
        {
          visitorId: visitorIdRef.current,
          path: currentPathRef.current,
          eventType: "leave",
        },
        true
      );
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, []);

  return null;
}
