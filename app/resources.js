import { repository, repoStyle } from "./github.mjs";
export const categories = [
  "Webs",
  "Repositorios",
  "Herramientas",
  "Diseño",
  "IA",
  "Lecturas",
];
export const initial = [
  [
    "Build Your Own X",
    "codecrafters-io/build-your-own-x",
    "Construye un intérprete, un buscador o una base de datos desde cero con guías paso a paso.",
    "build",
  ],
  [
    "App Ideas",
    "florinpop17/app-ideas",
    "Elige un proyecto según tu nivel y practica con historias de usuario y funciones extra.",
    "ideas",
  ],
  [
    "Developer Roadmap",
    "nilbuild/developer-roadmap",
    "Rutas de aprendizaje y guías para decidir qué estudiar según tu especialidad.",
    "roadmap",
  ],
  [
    "Public APIs",
    "public-apis/public-apis",
    "Explora APIs gratuitas por categoría y consulta sus requisitos de autenticación.",
    "apis",
  ],
  [
    "Free for Dev",
    "ripienaar/free-for-dev",
    "Encuentra servicios con planes gratuitos para alojar, probar y monitorizar tus proyectos.",
    "free",
  ],
  [
    "33 JavaScript Concepts",
    "leonardomso/33-js-concepts",
    "Repasa 33 conceptos de JavaScript, desde el ámbito de las variables hasta la asincronía.",
    "javascript",
  ],
].map(([title, path, description, art]) => ({
  id: path,
  title,
  url: "https://github.com/" + path,
  description,
  category: "Repositorios",
  art,
}));

const brands = new Set([
  "framer",
  "supabase",
  "react",
  "awwwards",
  "figma",
  "linear",
  "vite",
  "github",
]);
export function artwork(url) {
  const repo = repository(url);
  if (repo) {
    const known = initial.find(
      (item) => item.id.toLowerCase() === repo.path.toLowerCase(),
    );
    return known?.art ?? repoStyle(repo);
  }
  const domain = new URL(url).hostname.replace(/^www[.]/, "");
  if (domain === "claude.ai") return "claude";
  if (domain === "nextjs.org") return "nextdotjs";
  if (domain === "vuejs.org") return "vuedotjs";
  const [name, tld] = domain.split(".");
  return brands.has(name) &&
    ["com", "dev", "app"].includes(tld) &&
    domain === name + "." + tld
    ? name
    : null;
}
