import { ArrowRight } from "lucide-react";
import React from "react";
import { IoCheckmarkCircleOutline } from "react-icons/io5";
import { useTranslation } from "react-i18next";

const Reference = () => {
  const { t } = useTranslation();
  const standards = t("home.reference.standards", { returnObjects: true });

  return (
    <section className="reference-section">
      <div className="container">
        <div className="reference-header">
          <span className="section-eyebrow centered">{t("home.ui.referenceEyebrow")}</span>
          <h2 className="reference-main-title">{t("home.reference.title")}</h2>
        </div>

        <div className="reference-content">
          {standards.map((text, index) => (
            <div key={index} className="reference-item">
              <IoCheckmarkCircleOutline className="ref-icon" />
              <span className="ref-text">{text}</span>
            </div>
          ))}
          <div className="reference-item">
            <IoCheckmarkCircleOutline className="ref-icon" />
            <span className="ref-text">
              {t("home.reference.complexStandard")}
              <button type="button" className="ref-inline-btn">
                {t("home.reference.findOutMore")}
              </button>
            </span>
          </div>
        </div>

        <div className="center-cta-wrap">
          <button type="button" className="read-more">
            {t("home.reference.readMore")} <ArrowRight size={17} />
          </button>
        </div>
      </div>
    </section>
  );
};

export default Reference;
