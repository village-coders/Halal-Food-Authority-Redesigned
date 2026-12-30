import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, ShieldCheck, Globe2, Award, CheckCircle2 } from "lucide-react";
import sealLogo from "../assets/imgi_19_Green-logo.png";

export default function Hero() {
  const { t, i18n } = useTranslation();
  const { lng } = useParams();

  const currentLang = lng ?? i18n.resolvedLanguage ?? "en";

  const credentials = [
    { icon: <ShieldCheck size={16} />, text: "Independent Islamic Scholarly & Technical Audits" },
    { icon: <Globe2 size={16} />, text: "Recognised Across GCC, Indonesia, Malaysia & Europe" },
    { icon: <Award size={16} />, text: "Food, Beverages, Cosmetics, Pharma & Packaging" },
    { icon: <CheckCircle2 size={16} />, text: "Aligned with OIC/SMIIC, GSO & ISO Standards" },
  ];

  return (
    <section className="hero geo-pattern-bg">
      <div className="container">
        <div className="hero-layout">
          <div className="hero-text">
            <motion.div
              className="hero-badge"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="hero-badge-dot" />
              <span>Est. 1994 · United Kingdom</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              {t("home.hero.title")}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            >
              {t("home.hero.description")}
            </motion.p>

            <motion.div
              className="hero-buttons"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <a
                href="https://hfaportal.company"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-white"
              >
                {t("home.hero.apply")}
                <ArrowUpRight size={17} />
              </a>
              <Link
                to={`/${currentLang}/find-more-halal-food-authourity`}
                className="btn-outline"
              >
                {t("home.hero.findMore")}
                <ArrowRight size={17} />
              </Link>
            </motion.div>
          </div>

          <motion.aside
            className="hero-seal-card"
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="hero-seal-header">
              <div className="hero-seal-logo">
                <img src={sealLogo} alt="HFA Certification Seal" />
              </div>
              <div>
                <div className="hero-seal-title">Global Halal Assurance</div>
                <div className="hero-seal-sub">Accredited Authority · UK</div>
              </div>
            </div>

            <ul className="hero-seal-list">
              {credentials.map((item, idx) => (
                <li key={idx}>
                  <span className="hero-seal-icon">{item.icon}</span>
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
          </motion.aside>
        </div>

        <motion.div
          className="stats"
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="stat-item">
            <strong>{t("home.hero.stats.clients.number")}</strong>
            <span>{t("home.hero.stats.clients.text")}</span>
          </div>
          <div className="stat-item">
            <strong>{t("home.hero.stats.products.number")}</strong>
            <span>{t("home.hero.stats.products.text")}</span>
          </div>
          <div className="stat-item">
            <strong>{t("home.hero.stats.certificates.number")}</strong>
            <span>{t("home.hero.stats.certificates.text")}</span>
          </div>
          <div className="stat-item">
            <strong>{t("home.hero.stats.recognition.number")}</strong>
            <span>{t("home.hero.stats.recognition.text")}</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
