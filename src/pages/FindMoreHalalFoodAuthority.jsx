import React from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

import iftar from "../assets/imgi_2_iftar.png";
import skinCare from "../assets/imgi_3_skincare.png";
import pills from "../assets/imgi_4_pills.png";
import ingredient from "../assets/imgi_5_ingredient.png";
import perfume from "../assets/imgi_6_perfume.png";
import cleaning from "../assets/imgi_7_cleaning.png";
import packaging from "../assets/imgi_8_labeling.png";

import UkImg from "../assets/imgi_16_CHEO36LDSRCFFLKHDEUBVTMYSU.avif";
import saudiImg from "../assets/552686_9733817_updates-696x398-1.jpg";
import uaeImg from "../assets/UAE-FLAG-ILOE-scheme-1.jpg";
import IndonesiaImg from "../assets/indonesia-flag_20170821100153_reuters.webp";
import MalaysiaImg from "../assets/UAE-FLAG-ILOE-scheme-1.jpg";
import OtherImg from "../assets/world-1.png";

const FindMoreHalalFoodAuthority = () => {
  const { t, i18n } = useTranslation();
  const { lng } = useParams();
  const navigate = useNavigate();

  const currentLang = lng ?? i18n.resolvedLanguage ?? "en";

  const categories = t("findMoreHalalFoodAuthority.productCategory.categories", {
    returnObjects: true,
  });
  const countries = t("findMoreHalalFoodAuthority.halalCertification.countries", {
    returnObjects: true,
  });

  const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "-60px" },
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
  };

  const categoryImages = [
    iftar,
    skinCare,
    pills,
    ingredient,
    perfume,
    cleaning,
    packaging,
  ];

  const categoryLinks = [
    `/${currentLang}/food-and-beverages`,
    `/${currentLang}/cosmetics`,
    `/${currentLang}/pharmaceuticals`,
    `/${currentLang}/ingredients`,
    `/${currentLang}/additives-aromas`,
    "",
    `/${currentLang}/packaging-materials`,
  ];

  const countryImages = [
    UkImg,
    saudiImg,
    uaeImg,
    IndonesiaImg,
    MalaysiaImg,
    OtherImg,
  ];

  return (
    <div className="cert-procedure">
      <section className="cert-hero geo-pattern-bg">
        <h1>{t("findMoreHalalFoodAuthority.pageTitle")}</h1>
      </section>

      <section className="find-more-halal">
        <div className="container">
          {/* Product Categories Header */}
          <div className="find-more-header">
            <span className="section-eyebrow centered">{t("home.ui.servicesEyebrow")}</span>
            <h2>{t("findMoreHalalFoodAuthority.productCategory.heading")}</h2>
            <p>{t("findMoreHalalFoodAuthority.productCategory.description")}</p>
          </div>

          {/* Product Categories Grid */}
          <div className="grid-container">
            {categories.map((category, index) => {
              const linkTo = categoryLinks[index];
              return (
                <motion.article
                  className="grid-item"
                  key={category.id || index}
                  {...fadeInUp}
                  transition={{ ...fadeInUp.transition, delay: Math.min(index * 0.05, 0.25) }}
                >
                  <div className="grid-item-icon">
                    <img
                      src={categoryImages[index]}
                      loading="lazy"
                      alt={category.title.toLowerCase()}
                    />
                  </div>
                  <h3>{category.title}</h3>
                  <p>{category.description}</p>
                  {linkTo && category.linkText && (
                    <Link to={linkTo} className="find-more-card-link">
                      {category.linkText} <ArrowRight size={15} />
                    </Link>
                  )}
                </motion.article>
              );
            })}
          </div>

          {/* Countries Header */}
          <div className="find-more-header countries-header">
            <span className="section-eyebrow centered">{t("home.ui.partnersEyebrow")}</span>
            <h2>{t("findMoreHalalFoodAuthority.halalCertification.heading")}</h2>
            <p>{t("findMoreHalalFoodAuthority.halalCertification.description")}</p>
          </div>

          {/* Unified Responsive Countries Grid */}
          <div className="country-grid-container">
            {countries.map((country, index) => (
              <motion.div
                className="country-grid-item"
                key={country.id || index}
                {...fadeInUp}
                transition={{ ...fadeInUp.transition, delay: Math.min(index * 0.05, 0.25) }}
              >
                <div className="country-img-wrap">
                  <img
                    src={countryImages[index] || OtherImg}
                    loading="lazy"
                    alt={country.name}
                  />
                </div>
                <h3>{country.name}</h3>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="about-appointment-sec">
        <div className="about-app-overlay" />
        <div className="container about-appointment">
          <motion.h2 {...fadeInUp}>
            {t("findMoreHalalFoodAuthority.contactSection.heading")}
          </motion.h2>
          <motion.p {...fadeInUp}>
            {t("findMoreHalalFoodAuthority.contactSection.description")}
          </motion.p>
          <motion.button
            type="button"
            {...fadeInUp}
            onClick={() => navigate(`/${currentLang}/contact`)}
          >
            {t("findMoreHalalFoodAuthority.contactSection.buttonText")}
          </motion.button>
        </div>
      </section>
    </div>
  );
};

export default FindMoreHalalFoodAuthority;
