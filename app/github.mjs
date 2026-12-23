// Only the owner and repository name go to GitHub. Paths, query strings
// and fragments stay on the original link.
const reserved = new Set([
  "orgs",
  "users",
  "topics",
  "search",
  "settings",
  "marketplace",
  "features",
  "collections",
  "explore",
  "sponsors",
  "notifications",
  "login",
  "apps",
  "enterprise",
  "issues",
  "pulls",
  "discussions",
  "codespaces",
  "organizations",
  "account",
  "security",
  "events",
  "trending",
  "new",
  "about",
  "site",
  "contact",
  "resources",
  "solutions",
  "pricing",
  "copilot",
  "github-copilot",
  "partners",
  "readme",
  "customer-stories",
]);
export function repository(raw) {
  const text = raw.trim();
  if (!/^(?:https?:\/\/)?(?:www\.)?github\.com\//i.test(text)) return null;
  const url = new URL(/^https?:\/\//i.test(text) ? text : "https://" + text);
  const [, owner, segment] = url.pathname.split("/");
  const name = segment?.replace(/\.git$/i, "");
  if (
    !/^[a-z0-9][a-z0-9-]{0,38}$/i.test(owner) ||
    reserved.has(owner.toLowerCase()) ||
    !name ||
    !/^[-a-z0-9_.]{1,100}$/i.test(name) ||
    name === "." ||
    name === ".."
  )
    return null;
  return { owner, name, path: owner + "/" + name };
}

export function repoStyle({ name, path }) {
  const keywords = [
    [/roadmap|guide|learn|course|tutorial/i, "roadmap"],
    [/api|http|network|server/i, "apis"],
    [/idea|inspiration|design/i, "ideas"],
    [/awesome|free|tool|resource/i, "free"],
    [/javascript|typescript|react|vue|(?:^|[-.])(?:js|ts)$/i, "javascript"],
    [/build|kit|component|framework/i, "build"],
  ];
  const match = keywords.find(([pattern]) => pattern.test(name));
  if (match) return match[1];
  let index = 0;
  for (const char of path.toLowerCase())
    index = (index * 31 + char.charCodeAt(0)) >>> 0;
  return keywords[index % keywords.length][1];
}

function limit(text, max) {
  if (text.length <= max) return text;
  return (
    text
      .slice(0, max - 1)
      .replace(/[\uD800-\uDBFF]$/, "")
      .trimEnd() + "…"
  );
}

export async function fetchRepository(path, signal) {
  const response = await fetch("https://api.github.com/repos/" + path, {
    headers: { Accept: "application/vnd.github+json" },
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal,
  });
  if (!response.ok) throw Error("GitHub unavailable");
  const { name, description } = await response.json();
  if (typeof name !== "string" || !name) throw Error("Invalid repository");
  const summary = typeof description === "string" ? description.trim() : "";
  return {
    title: limit(name, 80),
    description: limit(summary, 160),
    truncated: summary.length > 160 || name.length > 80,
  };
}
