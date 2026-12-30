import { useState, useEffect } from "react";
import { NavLink, Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowUpRight, ChevronDown, Phone, Mail, ShieldCheck } from "lucide-react";
import { motion, useScroll, useSpring } from "framer-motion";
import logo from "../assets/Halal-food-authourity-logo-1.png";
import { LANGUAGES } from "../utils/languages";

export default function NavBar() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [scrolled, setScrolled] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { lng } = useParams();
  const { t, i18n } = useTranslation();

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    restDelta: 0.001,
  });

  const currentLang = lng ?? i18n.resolvedLanguage ?? "en";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const policyPaths = [
    "fee-policy",
    "complaints-committee",
    "provisions-for-the-use-of-hfa-logo",
    "hfa-impartiality-policy",
    "hfa-quality-policy",
    "hfa-corporate-and-financial-governance",
    "hfa-complaints-appeals-procedure",
    "halal-food-sampling-analysis-policy",
  ];

  const isParentActive = (pathSegment) => location.pathname.includes(pathSegment);
  const isPolicyActive = policyPaths.some((segment) => location.pathname.includes(segment));
  const isEventsActive = isParentActive("events") || isParentActive("our-events");

  const closeMenu = () => {
    setIsOpen(false);
    setActiveDropdown(null);
  };

  const toggleDropdown = (name) => {
    setActiveDropdown(activeDropdown === name ? null : name);
  };

  const handleLanguageChange = (e) => {
    const newLang = e.target.value;
    const langRegex = new RegExp(`^\\/(${LANGUAGES.map((l) => l.code).join("|")})`);
    const pathWithoutLang = location.pathname.replace(langRegex, "");
    navigate(`/${newLang}${pathWithoutLang || ""}`);
    setIsOpen(false);
  };

  const handleSignup = () => {
    window.open("https://hfaportal.company", "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <motion.div className="scroll-progress-bar" style={{ scaleX }} />

      <div className="top-utility-bar">
        <div className="container top-utility-inner">
          <div className="top-utility-left">
            <ShieldCheck size={14} color="#DFC07A" />
            <span className="top-utility-pill">{t("home.ui.utilityPill")}</span>
            <span className="top-utility-sep">·</span>
            <span>{t("home.ui.utilitySub")}</span>
          </div>
          <div className="top-utility-right">
            <a href="tel:+442084467127">
              <Phone size={13} />
              <span>+44 (0) 20 8446 7127</span>
            </a>
            <a href="mailto:info@halalfoodauthority.com">
              <Mail size={13} />
              <span>info@halalfoodauthority.com</span>
            </a>
          </div>
        </div>
      </div>

      <header className={`navbar ${scrolled ? "scrolled" : ""}`}>
        <div className="container nav-content">
          <div className="logo">
            <Link to={`/${currentLang}`} onClick={closeMenu}>
              <img loading="lazy" src={logo} alt="Halal Food Authority Logo" />
            </Link>
          </div>

          {isOpen && (
            <div
              className="mobile-nav-backdrop"
              onClick={closeMenu}
              aria-hidden="true"
            />
          )}

          <nav className={isOpen ? "nav-links open" : "nav-links"} aria-label="Primary Navigation">
            <NavLink onClick={closeMenu} to={`/${currentLang}`} end className={({ isActive }) => (isActive ? "active" : "")}>
              {t("home.nav.home")}
            </NavLink>

            <NavLink onClick={closeMenu} to={`/${currentLang}/about`} className={({ isActive }) => (isActive ? "active" : "")}>
              {t("home.nav.about")}
            </NavLink>

            <div className={`dropdown ${activeDropdown === "cert" ? "active" : ""} ${isParentActive("certification") ? "active-parent" : ""}`}>
              <button className="nav-link" type="button" onClick={() => toggleDropdown("cert")}>
                {t("home.nav.certification")} <ChevronDown className="caret" size={14} />
              </button>
              <div className="dropdown-menu">
                <NavLink onClick={closeMenu} to={`/${currentLang}/certification/procedure`}>{t("home.certification.procedure")}</NavLink>
                <a onClick={closeMenu} target="_blank" rel="noopener noreferrer" href="https://hfaportal.company">{t("home.certification.apply")}</a>
                <NavLink onClick={closeMenu} to={`/${currentLang}/certification/termination`}>{t("home.certification.termination")}</NavLink>
              </div>
            </div>

            <div className={`dropdown ${activeDropdown === "policy" ? "active" : ""} ${isPolicyActive ? "active-parent" : ""}`}>
              <button className="nav-link" type="button" onClick={() => toggleDropdown("policy")}>
                {t("home.nav.policies")} <ChevronDown className="caret" size={14} />
              </button>
              <div className="dropdown-menu">
                <NavLink onClick={closeMenu} to={`/${currentLang}/fee-policy`}>{t("home.policies.feePolicy")}</NavLink>
                <NavLink onClick={closeMenu} to={`/${currentLang}/complaints-committee`}>{t("home.policies.complaintsCommittee")}</NavLink>
                <NavLink onClick={closeMenu} to={`/${currentLang}/provisions-for-the-use-of-hfa-logo`}>{t("home.policies.logoUseProvisions")}</NavLink>
                <NavLink onClick={closeMenu} to={`/${currentLang}/hfa-impartiality-policy`}>{t("home.policies.impartialityPolicy")}</NavLink>
                <NavLink onClick={closeMenu} to={`/${currentLang}/hfa-quality-policy`}>{t("home.policies.qualityPolicy")}</NavLink>
                <NavLink onClick={closeMenu} to={`/${currentLang}/hfa-corporate-and-financial-governance`}>{t("home.policies.corporateGovernance")}</NavLink>
                <NavLink onClick={closeMenu} to={`/${currentLang}/hfa-complaints-appeals-procedure`}>{t("home.policies.complaintsAppealsProcedure")}</NavLink>
                <NavLink onClick={closeMenu} to={`/${currentLang}/halal-food-sampling-analysis-policy`}>{t("home.policies.samplingAnalysisPolicy")}</NavLink>
              </div>
            </div>

            <div className={`dropdown ${activeDropdown === "events" ? "active" : ""} ${isEventsActive ? "active-parent" : ""}`}>
              <button className="nav-link" type="button" onClick={() => { closeMenu(); navigate(`/${currentLang}/our-events`); }}>
                {t("home.nav.events")} <ChevronDown className="caret" size={14} />
              </button>
              <div className="dropdown-menu">
                <NavLink onClick={closeMenu} to={`/${currentLang}/events/hfa-planning-2025`}>{t("home.events.planning2025")}</NavLink>
                <NavLink onClick={closeMenu} to={`/${currentLang}/events/hfa-webinar-2020`}>{t("home.events.webinar2020")}</NavLink>
                <NavLink onClick={closeMenu} to={`/${currentLang}/events/ulemah-meeting-jan-2019`}>{t("home.events.ulemah2019")}</NavLink>
              </div>
            </div>

            <NavLink onClick={closeMenu} to={`/${currentLang}/faqs`} className={({ isActive }) => (isActive ? "active" : "")}>
              {t("home.nav.faqs")}
            </NavLink>

            <NavLink onClick={closeMenu} to={`/${currentLang}/contact`} className={({ isActive }) => (isActive ? "active" : "")}>
              {t("home.nav.contact")}
            </NavLink>

            <button onClick={() => { closeMenu(); handleSignup(); }} className="btn-primary mobile-only">
              {t("home.nav.signin")} <ArrowUpRight size={15} />
            </button>
          </nav>

          <div className="nav-actions">
            <div className="language-switcher notranslate" translate="no">
              <select
                value={currentLang}
                onChange={handleLanguageChange}
                aria-label="Select Language"
                className="notranslate"
                translate="no"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code} translate="no" className="notranslate">
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <button onClick={() => { closeMenu(); handleSignup(); }} className="btn-primary desktop-only">
              {t("home.nav.signin")} <ArrowUpRight size={15} />
            </button>

            <button
              type="button"
              className="menu-icon"
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle Menu"
              aria-expanded={isOpen}
            >
              <span className={isOpen ? "bar open" : "bar"} />
              <span className={isOpen ? "bar open" : "bar"} />
              <span className={isOpen ? "bar open" : "bar"} />
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
