import React from "react";
import { Facebook, Twitter, Instagram, Linkedin, ArrowUpRight, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import logo from "../assets/imgi_19_Green-logo.png";
import { Link, useParams } from "react-router-dom";

export default function Footer() {
  const { t, i18n } = useTranslation();
  const { lng } = useParams();

  const currentLang = lng ?? i18n.resolvedLanguage ?? "en";
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer-section geo-pattern-bg">
      <div className="container">
        {/* Executive Pre-Footer CTA */}
        <div className="footer-cta-banner">
          <div className="footer-cta-text">
            <span className="section-eyebrow light">Begin Your Certification</span>
            <h3>Ready to Certify Your Products Globally?</h3>
            <p>
              Partner with the UK&apos;s most trusted Halal certification authority to unlock international markets with confidence.
            </p>
          </div>
          <div className="footer-cta-actions">
            <a
              target="_blank"
              rel="noopener noreferrer"
              href="https://hfaportal.company"
              className="footer-cta-btn-gold"
            >
              {t("home.footer.links.apply")} <ArrowUpRight size={16} />
            </a>
            <Link to={`/${currentLang}/contact`} className="footer-cta-btn-ghost">
              {t("home.footer.links.contact")} <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>

      <div className="container footer-grid">
        {/* Branding & Logo Column */}
        <div className="footer-col branding">
          <div className="footer-logo">
            <img loading="lazy" src={logo} alt="HFA Approved Logo" />
          </div>
          <p className="footer-tagline">{t("home.footer.branding.tagline")}</p>
        </div>

        {/* Quick Links Column */}
        <div className="footer-col">
          <h4 className="footer-heading">{t("home.footer.quickLinks")}</h4>
          <ul className="footer-links">
            <li><Link to={`/${currentLang}`}>{t("home.footer.links.home")}</Link></li>
            <li><Link to={`/${currentLang}/about`}>{t("home.footer.links.about")}</Link></li>
            <li><Link to={`/${currentLang}/faqs`}>{t("home.footer.links.faq")}</Link></li>
            <li><Link to={`/${currentLang}/contact`}>{t("home.footer.links.contact")}</Link></li>
          </ul>
        </div>

        {/* Important Links Column */}
        <div className="footer-col">
          <h4 className="footer-heading">{t("home.footer.importantLinks")}</h4>
          <ul className="footer-links">
            <li>
              <a target="_blank" rel="noopener noreferrer" href="https://hfaportal.company">
                {t("home.footer.links.apply")}
              </a>
            </li>
            <li><Link to={`/${currentLang}/our-events`}>{t("home.footer.links.events")}</Link></li>
            <li><Link to={`/${currentLang}/fee-policy`}>{t("home.footer.links.feePolicy")}</Link></li>
            <li><Link to={`/${currentLang}/hfa-quality-policy`}>{t("home.footer.links.qualityPolicy")}</Link></li>
            <li><Link to={`/${currentLang}/certification/procedure`}>{t("home.footer.links.procedure")}</Link></li>
          </ul>
        </div>

        {/* Contact Us Column */}
        <div className="footer-col">
          <h4 className="footer-heading">{t("home.footer.contactUs")}</h4>
          <div className="contact-info">
            <p>{t("home.footer.contact.address")}</p>
            <p className="contact-item">{t("home.footer.contact.phone")}</p>
            <br />
            <a href="mailto:info@halalfoodauthority.com" className="contact-item">
              {t("home.footer.contact.email")}
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="footer-bottom">
        <div className="container bottom-content">
          <div className="copyright">
            {t("home.footer.copyright", { year: currentYear })}
          </div>
          <div className="legal-links">
            <a href="#">{t("home.footer.links.terms")}</a>
            <a href="#">{t("home.footer.links.privacy")}</a>
          </div>
          <div className="social-icons">
            <a
              target="_blank"
              rel="noopener noreferrer"
              href="https://www.facebook.com/HalalFoodAuthorityUK?_rdc=2&_rdr#"
              aria-label={t("home.footer.social.facebook")}
            >
              <Facebook size={18} />
            </a>
            <a
              target="_blank"
              rel="noopener noreferrer"
              href="https://x.com/hfa_uk?lang=en-GB"
              aria-label={t("home.footer.social.twitter")}
            >
              <Twitter size={18} />
            </a>
            <a
              target="_blank"
              rel="noopener noreferrer"
              href="https://www.instagram.com/halalfoodauthority_uk/"
              aria-label={t("home.footer.social.instagram")}
            >
              <Instagram size={18} />
            </a>
            <a
              target="_blank"
              rel="noopener noreferrer"
              href="https://www.linkedin.com/company/halal-food-authority-limited?trk=public_profile_topcard-current-company&originalSubdomain=uk"
              aria-label={t("home.footer.social.linkedin")}
            >
              <Linkedin size={18} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
