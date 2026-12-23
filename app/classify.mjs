import { repository } from "./github.mjs";

const signals = [
  [
    "Lecturas",
    /\b(blog|posts?|articles?|articulos?|newsletter|tutorials?|tutoriales|articulo|curso|course|guides?|guias?|docs|documentation|documentacion|manual|handbook|learn|aprende|books?|libros?|reading|lecturas?)\b/,
  ],
  [
    "IA",
    /\b(ai|ia|chatgpt|openai|claude|anthropic|llms?|llama|gemini|copilot|huggingface|deepseek|machine learning|artificial intelligence|inteligencia artificial|language models?|modelos? de lenguaje|generative|generativa|chatbot|prompts?)\b/,
  ],
  [
    "Diseño",
    /\b(design|diseno|figma|framer|dribbble|awwwards|behance|canva|fonts?|icons?|iconos?|color|colors|colores|typography|tipografia|palettes?|paletas?|ui|ux|inspiration|illustrations?|ilustraciones|mockups?|prototyping)\b/,
  ],
  [
    "Herramientas",
    /\b(tool|tools|toolkit|terminal|herramientas?|utilities|utility|utilidades?|generador|generator|converter|conversor|editor|playground|hosting|deployment|deploy|vercel|netlify|supabase|database|base de datos|framework|library|biblioteca|libreria|automation|automatizacion|productivity|productividad|compiler|api|debugger|npmjs|app|software|saas)\b/,
  ],
];
function normalize(value) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[_-]/g, " ");
}
export function suggestCategory(url, title = "", description = "") {
  if (repository(url)) return "Repositorios";
  const { hostname, pathname } = new URL(url);
  if (
    /^(?:www\.)?(?:gitlab\.com|bitbucket\.org)$/.test(hostname) &&
    /^\/[^/]+\/[^/]+/.test(pathname)
  )
    return "Repositorios";
  if (
    /^(?:.+\.)?(?:medium\.com|substack\.com|dev\.to|hashnode\.dev)$/.test(
      hostname,
    )
  )
    return "Lecturas";
  const domain = normalize(hostname);
  const route = normalize(pathname);
  if (signals[0][1].test(domain + " " + route)) return "Lecturas";
  if (domain.endsWith(".ai")) return "IA";
  for (const text of [
    domain,
    normalize(title),
    normalize(description),
    route,
  ]) {
    const match = signals.find(([, pattern]) => pattern.test(text));
    if (match) return match[0];
  }
  return "Webs";
}
