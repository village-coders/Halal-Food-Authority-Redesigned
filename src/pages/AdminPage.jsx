import { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  RotateCcw,
  Save,
  ShieldCheck,
  User,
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

export default function AdminPage() {
  const { t } = useTranslation();
  const { setHeroRecord } = useHeroContent();

  const [checkingSession, setCheckingSession] = useState(true);
  const [session, setSession] = useState(null);
  const [authConfigured, setAuthConfigured] = useState(true);
  const [storageMode, setStorageMode] = useState("local-file");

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
  const [feedback, setFeedback] = useState(null); // { type: 'success'|'error'|'warning', text }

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
        text: "Could not reach /api/content/hero. Loaded default hero text.",
      });
    } finally {
      setLoadingContent(false);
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
          await loadHeroContent();
        } else {
          setAuthConfigured(json.authConfigured !== false);
        }
      } catch {
        if (active) setAuthConfigured(false);
      } finally {
        if (active) setCheckingSession(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadHeroContent]);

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
      await loadHeroContent();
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

  const storageBadge =
    storageMode === "redis"
      ? { cls: "live", text: "Cloud Storage Connected (Upstash Redis)" }
      : storageMode === "local-file"
      ? { cls: "live", text: "Local Sync Active (src/locales/en.json)" }
      : { cls: "warn", text: "Connect Upstash Redis on Vercel to Save Live" };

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
              headline, description, and key statistics.
            </p>

            {!authConfigured && (
              <div className="admin-alert warning" style={{ marginBottom: 18 }}>
                <AlertCircle size={18} />
                <span>
                  Admin credentials are not configured in environment variables yet.
                  Add <code>ADMIN_USERNAME</code>, <code>ADMIN_PASSWORD_HASH</code>,
                  and <code>ADMIN_SESSION_SECRET</code>.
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
                disabled={loginLoading || !authConfigured}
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
                  <div className="admin-topbar-sub">Hero Content Manager</div>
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
                <h2>Homepage Hero Editor</h2>
                <p>
                  Update the main headline, description, and the 4 global statistics
                  shown on the HFA homepage.
                </p>
              </div>
              <div className={`admin-status-chip ${storageBadge.cls}`}>
                <Database size={14} />
                {storageBadge.text}
              </div>
            </div>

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
          </main>
        </div>
      )}
    </>
  );
}
