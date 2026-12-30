import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

export default function Manual() {
  const { t } = useTranslation();

  return (
    <section className="manual geo-pattern-bg">
      <div className="background-overlay" />
      <motion.div
        className="container manual-content"
        initial={{ opacity: 0, y: 26 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="section-eyebrow centered light">{t("home.ui.manualEyebrow")}</span>
        <h2 className="manual-title">{t("home.manual.title")}</h2>

        <p className="manual-description">
          {t("home.manual.description")}
        </p>

        <button className="btn-secondary-rect" type="button">
          {t("home.manual.cta")}
          <ArrowRight size={17} />
        </button>
      </motion.div>
    </section>
  );
}
