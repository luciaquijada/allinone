import Metrics from "./Metrics";
import { Language } from "./Language";
import { cookies } from "next/headers";
import "@fontsource-variable/inter/index.css";
import "./tokens.css";
import "./style.css";

export const metadata = {
  title: "allinone · quijada dev",
  description:
    "Una colección de webs, repositorios y herramientas para diseñar y programar.",
  icons: { icon: "/quijada-dev-isotipo.png" },
};

export default async function Layout({ children }) {
  const lang =
    (await cookies()).get("allinone-language")?.value === "en" ? "en" : "es";
  const theme =
    (await cookies()).get("allinone-theme")?.value === "light"
      ? "light"
      : "dark";
  return (
    <html data-qd-theme={theme} lang={lang} data-qd-surface="operate">
      <body>
        <Language initial={lang}>{children}</Language>
        {process.env.VERCEL_ENV === "production" && <Metrics />}
      </body>
    </html>
  );
}
