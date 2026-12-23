"use client";
import { Sun, Contrast, Languages } from "lucide-react";
import { useLanguage } from "./Language";

function toggleTheme() {
  const root = document.documentElement;
  const theme = root.dataset.qdTheme === "light" ? "dark" : "light";
  root.dataset.qdTheme = theme;
  document.cookie =
    "allinone-theme=" + theme + "; Path=/; Max-Age=31536000; SameSite=Lax";
}
export function Preferences() {
  const { lang, t, toggle } = useLanguage();
  const label = lang === "es" ? "Switch to English" : "Cambiar a español";
  return (
    <div className="preferences">
      <button className="theme" onClick={toggleTheme}>
        <span className="dark-only" title={t("Modo claro")}>
          <Sun />
          <span className="sr">{t("Modo claro")}</span>
        </span>
        <span className="light-only" title={t("Modo oscuro")}>
          <Contrast />
          <span className="sr">{t("Modo oscuro")}</span>
        </span>
      </button>
      <button onClick={toggle} aria-label={label} title={label}>
        <Languages />
        {lang === "es" ? "EN" : "ES"}
      </button>
    </div>
  );
}
export default function Header({ children }) {
  const { t } = useLanguage();
  return (
    <header>
      <nav>
        <a href="/" className="brand" aria-label={t("Inicio de allinone")}>
          <span className="wordmark">
            <img
              src="/quijada-dev-logo-horizontal-dark.png"
              alt="quijada dev"
            />
          </span>
        </a>
        <Preferences />
        {children}
      </nav>
    </header>
  );
}
