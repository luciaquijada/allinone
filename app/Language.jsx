"use client";
import { createContext, useContext, useState } from "react";
import english from "./english.json";

const Locale = createContext(null);
export function Language({ initial, children }) {
  const [lang, setLang] = useState(initial);
  function toggle() {
    const next = lang === "es" ? "en" : "es";
    document.cookie =
      "allinone-language=" + next + "; Path=/; Max-Age=31536000; SameSite=Lax";
    document.documentElement.lang = next;
    setLang(next);
  }
  function t(text) {
    return lang === "en" && Object.hasOwn(english, text) ? english[text] : text;
  }
  return (
    <Locale.Provider value={{ lang, t, toggle }}>{children}</Locale.Provider>
  );
}
export const useLanguage = () => useContext(Locale);
