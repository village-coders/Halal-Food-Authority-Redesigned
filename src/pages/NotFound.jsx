import React from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const NotFound = () => {
  const { t, i18n } = useTranslation();
  const { lng } = useParams();
  const currentLang = lng ?? i18n.resolvedLanguage ?? "en";

  return (
    <section
      style={{
        minHeight: "65vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: "80px 24px",
        background: "var(--ivory-50)",
      }}
    >
      <span className="section-eyebrow centered">Error 404</span>
      <h1
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "clamp(4.5rem, 10vw, 7.5rem)",
          fontWeight: 700,
          lineHeight: 1,
          color: "var(--emerald-900)",
          marginBottom: "16px",
        }}
      >
        404
      </h1>
      <h2
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "clamp(1.8rem, 3vw, 2.4rem)",
          color: "var(--emerald-950)",
          marginBottom: "14px",
        }}
      >
        {t("notFound.title", "Page Not Found")}
      </h2>
      <p
        style={{
          color: "var(--ink-500)",
          maxWidth: "460px",
          lineHeight: 1.7,
          marginBottom: "32px",
        }}
      >
        {t("notFound.message", "The page you are looking for does not exist.")}
      </p>
      <Link to={`/${currentLang}`} className="btn-primary" style={{ textDecoration: "none" }}>
        <ArrowLeft size={16} />
        {t("notFound.backHome", "Go to Homepage")}
      </Link>
    </section>
  );
};

export default NotFound;
