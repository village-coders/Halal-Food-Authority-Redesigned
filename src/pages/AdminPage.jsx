import { useCallback, useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Globe2,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  Monitor,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Smartphone,
  Tablet,
  Trash2,
  User,
  Users,
} from "lucide-react";
import sealLogo from "../assets/imgi_19_Green-logo.png";
import { useHeroContent } from "../context/heroContext";
import "./AdminPage.css";

const DEFAULT_HERO = {
  title: "Get Halal Certified",
  description:
    "Discover untapped markets and expand across borders, ensuring that your products comply with halal standards. Attract a larger customer base, build trust in your brand, and boost your revenue. Partner with HFA to secure a reliable & authentic halal certification.",
  stats: {
    clients: {
      number: "1000+",
      text: "Clients across the globe trust our halal certification services.",
    },
    products: {
      number: "40000+",
      text: "Products certified to ensure comprehensive halal compliance.",
    },
    certificates: {
      number: "70000+",
      text: "Certificates issued worldwide for halal compliance.",
    },
    recognition: {
      number: "250+",
      text: "Globally recognized for excellence in halal certification.",
    },
  },
};

const STAT_META = [
  { key: "clients", label: "Stat 1 — Clients" },
  { key: "products", label: "Stat 2 — Products" },
  { key: "certificates", label: "Stat 3 — Certificates" },
  { key: "recognition", label: "Stat 4 — Recognition" },
];

const EMPTY_VISITORS = {
  summary: {
    activeNow: 0,
    totalVisitors: 0,
    totalPageViews: 0,
    uniqueCountries: 0,
    activeWindowSeconds: 120,
  },
  activeVisitors: [],
  allVisitors: [],
};

function countryCodeToFlag(code) {
  if (!code || code.length !== 2) return "";
  const upper = code.toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return "";
  return String.fromCodePoint(
    0x1f1e6 + upper.charCodeAt(0) - 65,
    0x1f1e6 + upper.charCodeAt(1) - 65
  );
}

function formatLocation(loc) {
  if (!loc) return { primary: "Unknown Location", secondary: "" };
  const cityRegion = [loc.city, loc.region].filter(Boolean).join(", ");
  const flag = countryCodeToFlag(loc.countryCode);
  const countryLabel = [flag, loc.country || "Unknown Location"].filter(Boolean).join(" ");
  if (cityRegion) {
    return { primary: cityRegion, secondary: countryLabel };
  }
  return { primary: countryLabel, secondary: loc.timezone || "" };
}

function formatRelativeTime(isoOrMs) {
  const ts = typeof isoOrMs === "number" ? isoOrMs : Date.parse(isoOrMs || 0);
  if (!ts) return "—";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 15) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
}

function DeviceIcon({ device, size = 15 }) {
  if (device === "Mobile") return <Smartphone size={size} />;
  if (device === "Tablet") return <Tablet size={size} />;
  return <Monitor size={size} />;
}

export default function AdminPage() {
  const { t } = useTranslation();
  const { setHeroRecord } = useHeroContent();

  const [checkingSession, setCheckingSession] = useState(true);
  const [session, setSession] = useState(null);
  const [serviceUnavailable, setServiceUnavailable] = useState(false);
  const [storageMode, setStorageMode] = useState("local-file");
  const [activeTab, setActiveTab] = useState("hero"); // "hero" | "visitors"

  // Login form state
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Hero editor state
  const [form, setForm] = useState(DEFAULT_HERO);
  const [applyToAllLanguages, setApplyToAllLanguages] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [updatedBy, setUpdatedBy] = useState("");
  const [loadingContent, setLoadingContent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Visitors analytics state
  const [visitorsData, setVisitorsData] = useState(EMPTY_VISITORS);
  const [visitorsStorageMode, setVisitorsStorageMode] = useState("local-file");
  const [loadingVisitors, setLoadingVisitors] = useState(false);
  const [visitorsError, setVisitorsError] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | online | offline | mobile | desktop
  const [clearingVisitors, setClearingVisitors] = useState(false);

  const loadHeroContent = useCallback(async () => {
    setLoadingContent(true);
    try {
      const res = await fetch("/api/content/hero", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (json.storageMode) setStorageMode(json.storageMode);
      const saved = json?.data?.content?.en;
      if (saved) {
        setForm({
          title: saved.title || DEFAULT_HERO.title,
          description: saved.description || DEFAULT_HERO.description,
          stats: {
            clients: saved.stats?.clients || DEFAULT_HERO.stats.clients,
            products: saved.stats?.products || DEFAULT_HERO.stats.products,
            certificates:
              saved.stats?.certificates || DEFAULT_HERO.stats.certificates,
            recognition:
              saved.stats?.recognition || DEFAULT_HERO.stats.recognition,
          },
        });
        setApplyToAllLanguages(Boolean(json?.data?.applyToAllLanguages));
        setLastUpdated(json?.data?.updatedAt || null);
        setUpdatedBy(json?.data?.updatedBy || "");
      } else {
        setForm(DEFAULT_HERO);
      }
    } catch {
      setFeedback({
        type: "warning",
        text: "Could not load saved hero text. Showing default values.",
      });
    } finally {
      setLoadingContent(false);
    }
  }, []);

  const loadVisitors = useCallback(async (silent = false) => {
    if (!silent) setLoadingVisitors(true);
    setVisitorsError("");
    try {
      const res = await fetch("/api/analytics/visitors", { cache: "no-store" });
      if (res.status === 401) {
        setSession(null);
        setLoginError("Your session expired. Please sign in again.");
        return;
      }
      if (!res.ok) {
        let msg = "Unable to load visitor activity right now.";
        try {
          const errJson = await res.json();
          if (errJson?.detail) {
            msg = `${errJson.error || msg} (${errJson.detail})`;
          } else if (errJson?.error) {
            msg = errJson.error;
          }
        } catch {
          // Keep default message
        }
        setVisitorsError(msg);
        return;
      }
      const json = await res.json();
      setVisitorsData({
        summary: json.summary || EMPTY_VISITORS.summary,
        activeVisitors: Array.isArray(json.activeVisitors) ? json.activeVisitors : [],
        allVisitors: Array.isArray(json.allVisitors) ? json.allVisitors : [],
      });
      if (json.storageMode) setVisitorsStorageMode(json.storageMode);
    } catch {
      setVisitorsError("Network error while loading visitors.");
    } finally {
      if (!silent) setLoadingVisitors(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const json = await res.json();
        if (!active) return;
        if (json.authenticated) {
          setSession({
            username: json.username,
            expiresAt: json.expiresAt,
          });
          setStorageMode(json.storageMode || "default");
          setServiceUnavailable(false);
          await Promise.all([loadHeroContent(), loadVisitors(false)]);
        }
      } catch {
        if (active) setServiceUnavailable(true);
      } finally {
        if (active) setCheckingSession(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadHeroContent, loadVisitors]);

  // Auto-refresh visitors every 10 seconds when authenticated and enabled
  useEffect(() => {
    if (!session || !autoRefresh) return;
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadVisitors(true);
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [session, autoRefresh, loadVisitors]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLoginError(json.error || "Sign in failed. Please check your credentials.");
        return;
      }
      setSession({ username: json.username, expiresAt: json.expiresAt });
      setPassword("");
      setFeedback(null);
      await Promise.all([loadHeroContent(), loadVisitors(false)]);
    } catch {
      setLoginError("Unable to reach the authentication server.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors on logout
    }
    setSession(null);
    setUsername("");
    setPassword("");
    setFeedback(null);
    setVisitorsData(EMPTY_VISITORS);
  };

  const updateStat = (key, field, value) => {
    setForm((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        [key]: {
          ...prev.stats[key],
          [field]: value,
        },
      },
    }));
    if (feedback) setFeedback(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await fetch("/api/content/hero", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          applyToAllLanguages,
        }),
      });
      const json = await res.json();

      if (res.status === 401) {
        setSession(null);
        setLoginError("Your session expired. Please sign in again.");
        return;
      }

      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json.error || "Could not save changes.",
        });
        return;
      }

      setHeroRecord(json.data);
      setStorageMode(json.storageMode || storageMode);
      setLastUpdated(json.data?.updatedAt || new Date().toISOString());
      setUpdatedBy(json.data?.updatedBy || session?.username || "admin");

      const note =
        json.storageMode === "local-file"
          ? "Saved to en.json — auto-translation to FR, DE, ES, IT has been triggered!"
          : `Published live! Languages updated: ${(json.translatedLanguages || ["en"]).join(", ").toUpperCase()}.`;

      setFeedback({ type: "success", text: note });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while saving hero content.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setForm(DEFAULT_HERO);
    setFeedback({
      type: "warning",
      text: "Default text loaded into editor. Click Save Changes to publish it.",
    });
  };

  const handleClearVisitors = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to clear the entire visitor history log?"
    );
    if (!confirmed) return;
    setClearingVisitors(true);
    setVisitorsError("");
    try {
      const res = await fetch("/api/analytics/visitors", { method: "DELETE" });
      if (res.status === 401) {
        setSession(null);
        return;
      }
      if (!res.ok) {
        setVisitorsError("Could not clear visitor log.");
        return;
      }
      setVisitorsData(EMPTY_VISITORS);
    } catch {
      setVisitorsError("Network error while clearing visitor log.");
    } finally {
      setClearingVisitors(false);
    }
  };

  const handleExportCsv = () => {
    const rows = [
      [
        "Status",
        "IP Address",
        "City",
        "Region",
        "Country",
        "Current/Last Page",
        "Page Views",
        "Device",
        "Browser",
        "OS",
        "Language",
        "Referrer",
        "First Seen",
        "Last Active",
      ],
    ];
    for (const v of filteredVisitors) {
      rows.push([
        v.online ? "Online" : "Offline",
        v.ip || "",
        v.location?.city || "",
        v.location?.region || "",
        v.location?.country || "",
        v.currentPath || "",
        String(v.pageViews || 0),
        v.device || "",
        v.browser || "",
        v.os || "",
        v.language || "",
        v.referrer || "",
        v.firstSeen || "",
        v.lastSeen || "",
      ]);
    }
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hfa-visitors-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const filteredVisitors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visitorsData.allVisitors.filter((v) => {
      if (statusFilter === "online" && !v.online) return false;
      if (statusFilter === "offline" && v.online) return false;
      if (statusFilter === "mobile" && v.device !== "Mobile" && v.device !== "Tablet") return false;
      if (statusFilter === "desktop" && v.device !== "Desktop") return false;
      if (!q) return true;
      const haystack = [
        v.ip,
        v.location?.city,
        v.location?.region,
        v.location?.country,
        v.currentPath,
        v.browser,
        v.os,
        v.device,
        v.referrer,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [visitorsData.allVisitors, searchQuery, statusFilter]);

  const activeStorageMode = activeTab === "visitors" ? visitorsStorageMode : storageMode;
  const storageBadge =
    activeStorageMode === "mongodb"
      ? { cls: "live", text: "Live Cloud Sync Connected" }
      : activeStorageMode === "local-file"
      ? { cls: "live", text: "Local Sync Active" }
      : { cls: "warn", text: "Storage Temporarily Unavailable" };

  return (
    <>
      <Helmet>
        <title>Admin Portal | Halal Food Authority</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      {checkingSession ? (
        <div className="admin-loading-screen">
          <Loader2 size={30} className="admin-spin" />
          <span>Verifying secure session...</span>
        </div>
      ) : !session ? (
        <main className="admin-auth-page geo-pattern-bg">
          <div className="admin-auth-card">
            <div className="admin-auth-brand">
              <div className="admin-auth-logo">
                <img src={sealLogo} alt="HFA Seal" />
              </div>
              <div>
                <div className="admin-auth-kicker">Halal Food Authority</div>
                <h1>Admin Portal</h1>
              </div>
            </div>

            <p className="admin-auth-subtitle">
              Sign in with your administrator credentials to manage the homepage hero
              content and view live website visitors.
            </p>

            {serviceUnavailable && (
              <div className="admin-alert warning" style={{ marginBottom: 18 }}>
                <AlertCircle size={18} />
                <span>
                  Sign-in is temporarily unavailable. Please try again later.
                </span>
              </div>
            )}

            <form className="admin-form" onSubmit={handleLogin}>
              <div className="admin-field">
                <label htmlFor="admin-username">Username</label>
                <div className="admin-input-wrap">
                  <User size={17} className="admin-input-icon" />
                  <input
                    id="admin-username"
                    type="text"
                    className="admin-input with-icon"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter admin username"
                    required
                  />
                </div>
              </div>

              <div className="admin-field">
                <label htmlFor="admin-password">Password</label>
                <div className="admin-input-wrap">
                  <Lock size={17} className="admin-input-icon" />
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    className="admin-input with-icon with-toggle"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
                    required
                  />
                  <button
                    type="button"
                    className="admin-eye-btn"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {loginError && (
                <div className="admin-alert error" role="alert">
                  <AlertCircle size={18} />
                  <span>{loginError}</span>
                </div>
              )}

              <button
                type="submit"
                className="admin-submit-btn"
                disabled={loginLoading}
              >
                {loginLoading ? (
                  <>
                    <Loader2 size={16} className="admin-spin" />
                    Signing In...
                  </>
                ) : (
                  <>
                    <Lock size={15} />
                    Sign In Securely
                  </>
                )}
              </button>
            </form>

            <div className="admin-auth-footer">
              <span className="admin-security-note">
                <ShieldCheck size={15} />
                Protected with HttpOnly signed session &amp; scrypt hashing
              </span>
              <Link to="/en" className="admin-back-link">
                <ArrowLeft size={14} /> Return to website
              </Link>
            </div>
          </div>
        </main>
      ) : (
        <div className="admin-shell">
          <header className="admin-topbar">
            <div className="admin-topbar-inner">
              <div className="admin-topbar-brand">
                <img src={sealLogo} alt="HFA Seal" className="admin-topbar-logo" />
                <div>
                  <div className="admin-topbar-title">HFA Admin</div>
                  <div className="admin-topbar-sub">Management Console</div>
                </div>
              </div>

              <div className="admin-topbar-actions">
                <span className="admin-user-pill">
                  <User size={14} />
                  {session.username}
                </span>
                <Link to="/en" className="admin-ghost-btn" target="_blank" rel="noopener noreferrer">
                  <ExternalLink size={14} />
                  View Site
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="admin-ghost-btn danger"
                >
                  <LogOut size={14} />
                  Sign Out
                </button>
              </div>
            </div>
          </header>

          <main className="admin-main">
            <div className="admin-page-head">
              <div>
                <h2>
                  {activeTab === "hero" ? "Homepage Hero Editor" : "Live Visitor Analytics"}
                </h2>
                <p>
                  {activeTab === "hero"
                    ? "Update the main headline, description, and the 4 global statistics shown on the HFA homepage."
                    : "Monitor who is currently browsing the website and review the full log of visitors, IP addresses, and locations."}
                </p>
              </div>
              <div className={`admin-status-chip ${storageBadge.cls}`}>
                <Database size={14} />
                {storageBadge.text}
              </div>
            </div>

            {/* Section Tabs */}
            <div className="admin-tabs" role="tablist" aria-label="Admin Sections">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "hero"}
                className={`admin-tab-btn ${activeTab === "hero" ? "active" : ""}`}
                onClick={() => setActiveTab("hero")}
              >
                <LayoutDashboard size={16} />
                Hero Editor
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "visitors"}
                className={`admin-tab-btn ${activeTab === "visitors" ? "active" : ""}`}
                onClick={() => {
                  setActiveTab("visitors");
                  loadVisitors(false);
                }}
              >
                <Users size={16} />
                Live Visitors
                <span className="admin-live-count-pill">
                  <span className="admin-live-dot" />
                  {visitorsData.summary.activeNow}
                </span>
              </button>
            </div>

            {activeTab === "hero" ? (
              <>
                {feedback && (
                  <div className={`admin-alert ${feedback.type}`} role="status">
                    {feedback.type === "success" ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      <AlertCircle size={18} />
                    )}
                    <span>{feedback.text}</span>
                  </div>
                )}

                <div className="admin-workspace">
                  {/* Editor Card */}
                  <section className="admin-card">
                    <div className="admin-card-header">
                      <h3>Hero Copy &amp; Statistics</h3>
                      <span>{loadingContent ? "Loading..." : "English source"}</span>
                    </div>

                    <form className="admin-form" onSubmit={handleSave}>
                      <div className="admin-section-label">Headline &amp; Description</div>

                      <div className="admin-field">
                        <div className="admin-field-row">
                          <label htmlFor="hero-title">Main Headline</label>
                          <span className="admin-char-count">
                            {form.title.length}/120
                          </span>
                        </div>
                        <input
                          id="hero-title"
                          type="text"
                          maxLength={120}
                          className="admin-input"
                          value={form.title}
                          onChange={(e) => {
                            setForm((p) => ({ ...p, title: e.target.value }));
                            if (feedback) setFeedback(null);
                          }}
                          required
                        />
                      </div>

                      <div className="admin-field">
                        <div className="admin-field-row">
                          <label htmlFor="hero-desc">Hero Description</label>
                          <span className="admin-char-count">
                            {form.description.length}/700
                          </span>
                        </div>
                        <textarea
                          id="hero-desc"
                          maxLength={700}
                          rows={4}
                          className="admin-textarea"
                          value={form.description}
                          onChange={(e) => {
                            setForm((p) => ({ ...p, description: e.target.value }));
                            if (feedback) setFeedback(null);
                          }}
                          required
                        />
                      </div>

                      <div className="admin-section-label">Statistics Strip (4 Cards)</div>

                      <div className="admin-stats-grid">
                        {STAT_META.map(({ key, label }) => (
                          <div className="admin-stat-box" key={key}>
                            <div className="admin-stat-box-title">{label}</div>
                            <div className="admin-field">
                              <label htmlFor={`stat-num-${key}`}>Number / Value</label>
                              <input
                                id={`stat-num-${key}`}
                                type="text"
                                maxLength={24}
                                className="admin-input"
                                value={form.stats[key].number}
                                onChange={(e) =>
                                  updateStat(key, "number", e.target.value)
                                }
                                placeholder="e.g. 1000+"
                                required
                              />
                            </div>
                            <div className="admin-field">
                              <label htmlFor={`stat-text-${key}`}>Caption</label>
                              <textarea
                                id={`stat-text-${key}`}
                                rows={2}
                                maxLength={220}
                                className="admin-textarea"
                                style={{ minHeight: 72 }}
                                value={form.stats[key].text}
                                onChange={(e) =>
                                  updateStat(key, "text", e.target.value)
                                }
                                required
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <label className="admin-checkbox-row">
                        <input
                          type="checkbox"
                          checked={applyToAllLanguages}
                          onChange={(e) => setApplyToAllLanguages(e.target.checked)}
                        />
                        <span>
                          Fallback to this English text on FR/DE/ES/IT if auto-translation
                          is temporarily unavailable (leave unchecked to preserve translated
                          locale files).
                        </span>
                      </label>

                      <div className="admin-actions-bar">
                        <button
                          type="submit"
                          className="admin-submit-btn"
                          disabled={saving}
                        >
                          {saving ? (
                            <>
                              <Loader2 size={16} className="admin-spin" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Save size={16} />
                              Save Changes
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          className="admin-secondary-btn"
                          onClick={loadHeroContent}
                          disabled={loadingContent || saving}
                        >
                          <RotateCcw size={14} />
                          Reload Saved
                        </button>

                        <button
                          type="button"
                          className="admin-secondary-btn"
                          onClick={handleResetDefaults}
                          disabled={saving}
                        >
                          Load Defaults
                        </button>
                      </div>
                    </form>
                  </section>

                  {/* Live Preview Card */}
                  <aside className="admin-card admin-preview-card">
                    <div className="admin-card-header">
                      <h3>Live Hero Preview</h3>
                      <span>Updates as you type</span>
                    </div>

                    <div className="admin-preview-hero">
                      <div className="admin-preview-badge">
                        {t("home.ui.heroBadge")}
                      </div>
                      <h4>{form.title || "Your Headline Here"}</h4>
                      <p>{form.description || "Your description will appear here."}</p>

                      <div className="admin-preview-stats">
                        {STAT_META.map(({ key }) => (
                          <div className="admin-preview-stat" key={key}>
                            <strong>{form.stats[key].number || "0+"}</strong>
                            <span>{form.stats[key].text}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="admin-meta-box">
                      <div>
                        <strong>Last updated:</strong>{" "}
                        {lastUpdated
                          ? new Date(lastUpdated).toLocaleString()
                          : "Using default locale content"}
                      </div>
                      {updatedBy && (
                        <div>
                          <strong>Updated by:</strong> {updatedBy}
                        </div>
                      )}
                      <div>
                        <strong>Route:</strong> /admin (hidden from search engines)
                      </div>
                    </div>
                  </aside>
                </div>
              </>
            ) : (
              <div className="admin-visitors-wrap">
                {visitorsError && (
                  <div className="admin-alert error" role="alert">
                    <AlertCircle size={18} />
                    <span>{visitorsError}</span>
                  </div>
                )}

                {/* 4 KPI Summary Cards */}
                <div className="admin-kpi-grid">
                  <div className="admin-kpi-card highlight">
                    <div className="admin-kpi-icon">
                      <Activity size={22} />
                    </div>
                    <div>
                      <div className="admin-kpi-value">
                        <span className="admin-live-dot" />
                        {visitorsData.summary.activeNow}
                      </div>
                      <div className="admin-kpi-label">Currently Viewing</div>
                    </div>
                  </div>

                  <div className="admin-kpi-card">
                    <div className="admin-kpi-icon">
                      <Users size={22} />
                    </div>
                    <div>
                      <div className="admin-kpi-value">
                        {visitorsData.summary.totalVisitors}
                      </div>
                      <div className="admin-kpi-label">Total Visitors</div>
                    </div>
                  </div>

                  <div className="admin-kpi-card">
                    <div className="admin-kpi-icon">
                      <Eye size={22} />
                    </div>
                    <div>
                      <div className="admin-kpi-value">
                        {visitorsData.summary.totalPageViews}
                      </div>
                      <div className="admin-kpi-label">Total Page Views</div>
                    </div>
                  </div>

                  <div className="admin-kpi-card">
                    <div className="admin-kpi-icon">
                      <Globe2 size={22} />
                    </div>
                    <div>
                      <div className="admin-kpi-value">
                        {visitorsData.summary.uniqueCountries}
                      </div>
                      <div className="admin-kpi-label">Countries Reached</div>
                    </div>
                  </div>
                </div>

                {/* Controls Toolbar */}
                <div className="admin-toolbar">
                  <div className="admin-toolbar-group">
                    <button
                      type="button"
                      className={`admin-toggle-chip ${autoRefresh ? "active" : ""}`}
                      onClick={() => setAutoRefresh((v) => !v)}
                    >
                      <span className={autoRefresh ? "admin-live-dot" : ""} />
                      Auto-refresh (10s): {autoRefresh ? "ON" : "OFF"}
                    </button>
                    <button
                      type="button"
                      className="admin-secondary-btn"
                      onClick={() => loadVisitors(false)}
                      disabled={loadingVisitors}
                    >
                      <RefreshCw
                        size={14}
                        className={loadingVisitors ? "admin-spin" : ""}
                      />
                      Refresh
                    </button>
                  </div>

                  <div className="admin-toolbar-group">
                    <button
                      type="button"
                      className="admin-secondary-btn"
                      onClick={handleExportCsv}
                      disabled={filteredVisitors.length === 0}
                    >
                      <Download size={14} />
                      Export CSV
                    </button>
                    <button
                      type="button"
                      className="admin-secondary-btn danger"
                      onClick={handleClearVisitors}
                      disabled={
                        clearingVisitors || visitorsData.allVisitors.length === 0
                      }
                    >
                      <Trash2 size={14} />
                      {clearingVisitors ? "Clearing..." : "Clear Log"}
                    </button>
                  </div>
                </div>

                {/* Currently Viewing Now */}
                <section className="admin-card">
                  <div className="admin-card-header">
                    <h3>Currently Viewing Now</h3>
                    <span>
                      {visitorsData.activeVisitors.length} active in last 2 min
                    </span>
                  </div>

                  {visitorsData.activeVisitors.length === 0 ? (
                    <div className="admin-empty-state">
                      <Activity size={32} />
                      <strong>No active visitors right now</strong>
                      <span>
                        Open the main website in another tab to see live visitors appear
                        here automatically.
                      </span>
                    </div>
                  ) : (
                    <div className="admin-live-grid">
                      {visitorsData.activeVisitors.map((v) => {
                        const loc = formatLocation(v.location);
                        return (
                          <div className="admin-live-card" key={v.visitorId}>
                            <div className="admin-live-card-top">
                              <span className="admin-ip-badge">{v.ip}</span>
                              <span className="admin-status-badge online">
                                <span className="admin-live-dot" /> Live
                              </span>
                            </div>

                            <div className="admin-live-meta">
                              <div className="admin-live-meta-row">
                                <MapPin size={15} />
                                <span>
                                  <strong>{loc.primary}</strong>
                                  {loc.secondary ? ` · ${loc.secondary}` : ""}
                                </span>
                              </div>
                              <div className="admin-live-meta-row">
                                <DeviceIcon device={v.device} size={15} />
                                <span>
                                  {v.browser} on {v.os} ({v.device})
                                </span>
                              </div>
                              <div className="admin-live-meta-row">
                                <Clock size={15} />
                                <span>
                                  Active {formatRelativeTime(v.lastSeenMs)} ·{" "}
                                  {v.pageViews} {v.pageViews === 1 ? "view" : "views"}
                                </span>
                              </div>
                              <div style={{ marginTop: 4 }}>
                                <span className="admin-path-pill" title={v.currentPath}>
                                  {v.currentPath}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* All Visitors History */}
                <section className="admin-card">
                  <div className="admin-card-header">
                    <h3>All Visitors History</h3>
                    <span>
                      Showing {filteredVisitors.length} of{" "}
                      {visitorsData.allVisitors.length}
                    </span>
                  </div>

                  <div className="admin-filters-bar">
                    <div className="admin-search-box">
                      <Search size={16} className="admin-search-icon" />
                      <input
                        type="text"
                        className="admin-search-input"
                        placeholder="Search IP, city, country, page, or browser..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>

                    <div className="admin-filter-chips">
                      {[
                        { id: "all", label: "All" },
                        { id: "online", label: "Online" },
                        { id: "offline", label: "Offline" },
                        { id: "desktop", label: "Desktop" },
                        { id: "mobile", label: "Mobile" },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          className={`admin-filter-chip ${statusFilter === f.id ? "active" : ""}`}
                          onClick={() => setStatusFilter(f.id)}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredVisitors.length === 0 ? (
                    <div className="admin-empty-state">
                      <Users size={32} />
                      <strong>No visitors match your filter</strong>
                      <span>
                        {visitorsData.allVisitors.length === 0
                          ? "Visitor records will appear automatically as people browse the website."
                          : "Try clearing your search text or selecting a different filter."}
                      </span>
                    </div>
                  ) : (
                    <>
                      {/* Desktop Table */}
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Status</th>
                              <th>IP Address</th>
                              <th>Location</th>
                              <th>Page</th>
                              <th>Device / Browser</th>
                              <th>Views</th>
                              <th>First Seen</th>
                              <th>Last Active</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredVisitors.map((v) => {
                              const loc = formatLocation(v.location);
                              return (
                                <tr key={v.visitorId}>
                                  <td>
                                    <span
                                      className={`admin-status-badge ${v.online ? "online" : "offline"}`}
                                    >
                                      {v.online && <span className="admin-live-dot" />}
                                      {v.online ? "Online" : "Offline"}
                                    </span>
                                  </td>
                                  <td>
                                    <span className="admin-ip-badge">{v.ip}</span>
                                  </td>
                                  <td>
                                    <div className="admin-location-cell">
                                      <span className="admin-location-main">
                                        {loc.primary}
                                      </span>
                                      {loc.secondary && (
                                        <span className="admin-location-sub">
                                          {loc.secondary}
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td>
                                    <span className="admin-path-pill" title={v.currentPath}>
                                      {v.currentPath}
                                    </span>
                                  </td>
                                  <td>
                                    <div className="admin-device-cell">
                                      <DeviceIcon device={v.device} size={15} />
                                      <span>
                                        {v.browser} · {v.os}
                                      </span>
                                    </div>
                                  </td>
                                  <td>
                                    <strong>{v.pageViews || 1}</strong>
                                  </td>
                                  <td style={{ whiteSpace: "nowrap" }}>
                                    {formatDateTime(v.firstSeen)}
                                  </td>
                                  <td style={{ whiteSpace: "nowrap" }}>
                                    {formatRelativeTime(v.lastSeenMs)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile Stacked Cards */}
                      <div className="admin-mobile-visitor-list">
                        {filteredVisitors.map((v) => {
                          const loc = formatLocation(v.location);
                          return (
                            <div className="admin-live-card" key={`m_${v.visitorId}`}>
                              <div className="admin-live-card-top">
                                <span className="admin-ip-badge">{v.ip}</span>
                                <span
                                  className={`admin-status-badge ${v.online ? "online" : "offline"}`}
                                >
                                  {v.online && <span className="admin-live-dot" />}
                                  {v.online ? "Online" : "Offline"}
                                </span>
                              </div>
                              <div className="admin-live-meta">
                                <div className="admin-live-meta-row">
                                  <MapPin size={15} />
                                  <span>
                                    <strong>{loc.primary}</strong>
                                    {loc.secondary ? ` · ${loc.secondary}` : ""}
                                  </span>
                                </div>
                                <div className="admin-live-meta-row">
                                  <DeviceIcon device={v.device} size={15} />
                                  <span>
                                    {v.browser} on {v.os} ({v.device})
                                  </span>
                                </div>
                                <div className="admin-live-meta-row">
                                  <Clock size={15} />
                                  <span>
                                    {formatRelativeTime(v.lastSeenMs)} ·{" "}
                                    {v.pageViews || 1}{" "}
                                    {v.pageViews === 1 ? "view" : "views"}
                                  </span>
                                </div>
                                <div className="admin-live-meta-row">
                                  <span style={{ fontSize: "0.75rem", color: "var(--ink-500)" }}>
                                    First seen: {formatDateTime(v.firstSeen)}
                                  </span>
                                </div>
                                <div style={{ marginTop: 4 }}>
                                  <span className="admin-path-pill">{v.currentPath}</span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </section>
              </div>
            )}
          </main>
        </div>
      )}
    </>
  );
}
