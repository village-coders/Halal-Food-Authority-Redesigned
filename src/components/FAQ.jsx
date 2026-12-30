import { useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";

export default function FAQ() {
  const [open, setOpen] = useState(1);
  const [open2, setOpen2] = useState(1);
  const navigate = useNavigate();
  const { lng } = useParams();

  const { t, i18n } = useTranslation();
  const currentLang = lng ?? i18n.resolvedLanguage ?? "en";

  const generalItems = [
    { id: 1, q: t("home.faq.questions.whatIsHalal"), a: t("home.faq.answers.whatIsHalal") },
    { id: 7, q: t("home.faq.questions.mechanicalSlaughtering"), a: t("home.faq.answers.mechanicalSlaughtering") },
    { id: 8, q: t("home.faq.questions.stunningAllowed"), a: t("home.faq.answers.stunningAllowed") },
    { id: 2, q: t("home.faq.questions.eNumbers"), a: t("home.faq.answers.eNumbers") },
    { id: 3, q: t("home.faq.questions.eNumbersImportance"), a: t("home.faq.answers.eNumbersImportance") },
  ];

  const corporateItems = [
    { id: 1, q: t("home.faq.questions.whyCertificationRequired"), a: t("home.faq.answers.whyCertificationRequired") },
    { id: 2, q: t("home.faq.questions.certificationCost"), a: t("home.faq.answers.certificationCost") },
    { id: 3, q: t("home.faq.questions.timeFrame"), a: t("home.faq.answers.timeFrame") },
    { id: 4, q: t("home.faq.questions.qualifiedTeam"), a: t("home.faq.answers.qualifiedTeam") },
    { id: 5, q: t("home.faq.questions.middleEastAcceptance"), a: t("home.faq.answers.middleEastAcceptance") },
  ];

  return (
    <section className="faq">
      <div className="container">
        <div className="faq-header">
          <span className="section-eyebrow centered">{t("home.ui.faqEyebrow")}</span>
          <h2 className="faq-main-title">{t("home.faq.title")}</h2>
          <div className="title-underline" />
          <p className="faq-subtitle">{t("home.faq.subtitle")}</p>
        </div>

        <div className="faq-grid">
          {/* Left Column: General Queries */}
          <div className="faq-column">
            <h3 className="column-title">{t("home.faq.categories.general")}</h3>
            <div className="faq-card">
              {generalItems.map((item) => {
                const isOpen = open === item.id;
                return (
                  <div key={item.id} className={`faq-item border-bottom ${isOpen ? "open" : ""}`}>
                    <button
                      type="button"
                      className={`faq-question ${isOpen ? "active" : ""}`}
                      onClick={() => setOpen(isOpen ? null : item.id)}
                      aria-expanded={isOpen}
                    >
                      <span>{item.q}</span>
                      <span className="faq-icon-circle">
                        <ChevronDown className={`icon ${isOpen ? "rotate" : ""}`} size={16} />
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: "easeInOut" }}
                          style={{ overflow: "hidden" }}
                        >
                          <div className="faq-answer">{item.a}</div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Corporate Queries */}
          <div className="faq-column">
            <h3 className="column-title">{t("home.faq.categories.corporate")}</h3>
            <div className="faq-card">
              {corporateItems.map((item) => {
                const isOpen = open2 === item.id;
                return (
                  <div key={item.id} className={`faq-item border-bottom ${isOpen ? "open" : ""}`}>
                    <button
                      type="button"
                      className={`faq-question ${isOpen ? "active" : ""}`}
                      onClick={() => setOpen2(isOpen ? null : item.id)}
                      aria-expanded={isOpen}
                    >
                      <span>{item.q}</span>
                      <span className="faq-icon-circle">
                        <ChevronDown className={`icon ${isOpen ? "rotate" : ""}`} size={16} />
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: "easeInOut" }}
                          style={{ overflow: "hidden" }}
                        >
                          <div className="faq-answer">{item.a}</div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="center-cta-wrap">
          <button
            type="button"
            className="read-more"
            onClick={() => navigate(`/${currentLang}/faqs`)}
          >
            {t("home.faq.readMore")} <ArrowRight size={17} />
          </button>
        </div>
      </div>
    </section>
  );
}
