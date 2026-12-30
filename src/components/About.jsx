import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { ShieldCheck, Globe2, Scale } from "lucide-react";
import mosque from "../assets/mosque.webp";

export default function About() {
  const { t } = useTranslation();

  const pillarTitles = t("home.ui.aboutPillars", { returnObjects: true });
  const pillarIcons = [
    <ShieldCheck key="s" size={20} className="about-pillar-icon" />,
    <Globe2 key="g" size={20} className="about-pillar-icon" />,
    <Scale key="sc" size={20} className="about-pillar-icon" />,
  ];
  const pillars = (Array.isArray(pillarTitles) ? pillarTitles : []).map((title, idx) => ({
    icon: pillarIcons[idx],
    title,
  }));

  return (
    <section className="about">
      <div className="container">
        <motion.div
          className="about-header"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="section-eyebrow centered">{t("home.ui.aboutEyebrow")}</span>
          <h2 className="about-title">{t("home.about.title")}</h2>
        </motion.div>

        <div className="about-content">
          <motion.div
            className="about-text"
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <p>{t("home.about.p1")}</p>
            <p>{t("home.about.p2")}</p>

            <div className="about-pillars">
              {pillars.map((pillar, idx) => (
                <div key={idx} className="about-pillar-item">
                  {pillar.icon}
                  <span className="about-pillar-title">{pillar.title}</span>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            className="about-image"
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <img loading="lazy" src={mosque} alt="Mosque at sunset" />
            <div className="about-float-badge">
              <span className="about-float-num">30+</span>
              <span className="about-float-label">{t("home.ui.aboutBadgeLabel")}</span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
