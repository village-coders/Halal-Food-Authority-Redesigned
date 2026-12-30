import React from "react";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import image from "../assets/imgi_16_ezgif.com-animated-gif-maker-2-5 (1).gif";
import image2 from "../assets/imgi_17_Press-Release.png";
import image3 from "../assets/imgi_24_UK-and-Indonesia-Promote-New-Economic-Ties-768x432.png";
import { Link, useParams } from "react-router-dom";

export default function RecentNews() {
  const { t, i18n } = useTranslation();
  const { lng } = useParams();

  const currentLang = lng ?? i18n.resolvedLanguage ?? "en";

  const newsItems = t("home.news.newsItems", { returnObjects: true });
  const images = [image, image2, image3];
  const badges = t("home.ui.newsBadges", { returnObjects: true });
  const newsLinks = [
    `/${currentLang}/our-clients`,
    `/${currentLang}/uk-parliament-debate-on-banning-non-stun-slaughter-on-9th-may-hfa-perspective`,
    `/${currentLang}/exporting-your-products-to-indonesia`,
  ];

  return (
    <section className="news-section">
      <div className="container">
        <div className="news-header">
          <span className="section-eyebrow">{t("home.ui.newsEyebrow")}</span>
          <h2 className="news-main-title">{t("home.news.title")}</h2>
        </div>

        <div className="news-grid">
          {newsItems.map((item, index) => (
            <motion.article
              key={item.id}
              className="news-card"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.55, delay: index * 0.08 }}
            >
              <div className="news-image-wrapper">
                <span className="news-badge">{badges[index] || "News"}</span>
                <img loading="lazy" src={images[index]} alt={item.title} />
              </div>
              <div className="news-content">
                <h3 className="news-card-title">{item.title}</h3>
                <p className="news-excerpt">{item.excerpt}</p>
                <div className="news-footer-bar">
                  <Link to={newsLinks[index]} className="read-more">
                    {t("home.news.readMore")} <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
