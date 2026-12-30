import { CheckCircle, BarChart2, Newspaper, Users, FileText } from "lucide-react";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";

export default function Services() {
  const { t } = useTranslation();

  const serviceCards = [
    {
      num: "01",
      icon: <CheckCircle className="service-icon" size={26} />,
      title: t("home.services.audit.title"),
      text: t("home.services.audit.text"),
    },
    {
      num: "02",
      icon: <BarChart2 className="service-icon" size={26} />,
      title: t("home.services.products.title"),
      text: t("home.services.products.text"),
    },
    {
      num: "03",
      icon: <Newspaper className="service-icon" size={26} />,
      title: t("home.services.export.title"),
      text: t("home.services.export.text"),
    },
    {
      num: "04",
      icon: <Users className="service-icon" size={26} />,
      title: t("home.services.group.title"),
      text: t("home.services.group.text"),
    },
    {
      num: "05",
      icon: <FileText className="service-icon" size={26} />,
      title: t("home.services.inspection.title"),
      text: t("home.services.inspection.text"),
    },
  ];

  return (
    <section className="services">
      <div className="container">
        <div className="services-header-grid">
          <motion.div
            className="services-intro geo-pattern-bg"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.65 }}
          >
            <span className="section-eyebrow light">{t("home.ui.servicesEyebrow")}</span>
            <h2 className="services-title">{t("home.services.title")}</h2>
            <p>{t("home.services.intro")}</p>
          </motion.div>

          {serviceCards.map((card, idx) => (
            <motion.div
              key={card.num}
              className="service-card"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.55, delay: idx * 0.06 }}
            >
              <div className="service-card-top">
                <div className="service-icon-wrap">{card.icon}</div>
                <span className="service-num">{card.num}</span>
              </div>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
