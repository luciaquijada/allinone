"use client";
import { useLanguage } from "./Language";
import { useEffect, useRef, useState } from "react";
import {
  PanelsTopLeft,
  Compass,
  Orbit,
  MousePointer2,
  Layers3,
  Blocks,
  Lightbulb,
  Route,
  Network,
  PackageOpen,
  FileCode2,
  Bookmark,
  LogIn,
  BookmarkCheck,
  LoaderCircle,
  Save,
  LogOut,
  Plus,
  Search,
  LayoutGrid,
  List,
  Globe,
  CodeXml,
  Wrench,
  Palette,
  BrainCircuit,
  BookOpen,
  Layers,
  ArrowUpRight,
  ArrowDownWideNarrow,
  ChevronDown,
  PencilLine,
  X,
  Link2,
  Trash2,
  Copy,
  Check,
} from "lucide-react";
import Folder from "./Folder";
import { empty, useLinkForm } from "./useLinkForm";
import { repository, repoStyle } from "./github.mjs";
import { artwork, categories } from "./resources";

const repoIcons = {
  build: Blocks,
  ideas: Lightbulb,
  roadmap: Route,
  apis: Network,
  free: PackageOpen,
  javascript: FileCode2,
};
const webIcons = {
  build: PanelsTopLeft,
  ideas: MousePointer2,
  roadmap: Compass,
  apis: Orbit,
  free: Layers3,
  javascript: CodeXml,
};
const icons = [Globe, CodeXml, Wrench, Palette, BrainCircuit, BookOpen];
import Header from "./Header";
import { logout, mutate } from "./actions";
const key = "allinone-favorites";
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const host = (url) => new URL(url).hostname.replace(/^www\./, "");
function LinkCover({ url, category }) {
  const repo = repository(url);
  const domain = host(url);
  const art = artwork(url);
  const style = repo ? art : repoStyle({ name: domain, path: domain });
  const Icon = repo
    ? repoIcons[art]
    : category === "Webs"
      ? webIcons[style]
      : icons[categories.indexOf(category)] || Globe;
  return (
    <div className={"cover repository " + style} aria-hidden="true">
      {art && !repo ? (
        <img className="site-logo" alt="" src={"/" + art + ".svg"} />
      ) : (
        <Icon />
      )}
      <span>
        {repo ? <img src="/github.svg" alt="" /> : <Globe />}
        <b>{repo?.owner || domain}</b>
      </span>
    </div>
  );
}

export default function Collection({ links, admin }) {
  const { t, lang } = useLanguage();
  const [marks, setMarks] = useState([]);
  const [busy, setBusy] = useState(false);

  const items = (links ?? []).map((item) => ({
    ...item,
    favorite: marks.includes(item.id),
  }));
  const [query, search] = useState("");
  const [category, filter] = useState("");
  const [favorites, toggle] = useState(false);
  const [list, view] = useState(false);
  const [order, sort] = useState("Más recientes");
  const { draft, start, change, loading, status, preview } = useLinkForm();
  const [error, warn] = useState("");
  const [removing, confirmRemove] = useState(false);
  const [copied, copy] = useState(false);
  const [storageError, failed] = useState(false);
  const dialog = useRef(null),
    input = useRef(null);
  useEffect(() => {
    function read() {
      try {
        const value = JSON.parse(localStorage.getItem(key));
        if (Array.isArray(value)) setMarks(value);
      } catch {
        failed(true);
      }
    }
    function shortcut(e) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "k" &&
        !dialog.current?.open
      ) {
        e.preventDefault();
        input.current.focus();
      }
    }
    read();
    window.addEventListener("keydown", shortcut);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener("keydown", shortcut);
      window.removeEventListener("storage", read);
    };
  }, []);
  function update(id) {
    const next = marks.includes(id)
      ? marks.filter((x) => x !== id)
      : [...marks, id];
    setMarks(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      failed(false);
    } catch {
      failed(true);
    }
  }
  function open(item) {
    start(item);
    warn("");
    confirmRemove(false);
    copy(false);
    dialog.current.showModal();
  }
  function reset() {
    search("");
    filter("");
    toggle(false);
  }
  function submit(e) {
    e.preventDefault();
    if (loading || busy) return;
    let url;
    const raw = draft.url.trim();
    try {
      url = new URL(/^[a-z][\w+.-]*:/i.test(raw) ? raw : "https://" + raw);
      if (
        !["http:", "https:"].includes(url.protocol) ||
        !url.hostname.includes(".") ||
        url.username ||
        url.password
      )
        throw Error();
    } catch {
      return warn(
        "Introduce una dirección web válida, por ejemplo https://ejemplo.com.",
      );
    }
    if (
      items.some((i) => i.id !== draft.id && new URL(i.url).href === url.href)
    )
      return warn("Este enlace ya está en la colección.");
    const resource = {
      ...draft,
      url: url.href,
      title: draft.title.trim() || host(url),
      description: draft.description.trim(),
      description_en: draft.description_en.trim(),
    };
    save(draft.id ? "update" : "insert", resource);
  }
  async function save(mode, fields) {
    setBusy(true);
    try {
      const message = await mutate(mode, draft.id, fields);
      if (message) return warn(message);
      if (mode === "insert") {
        reset();
        sort("Más recientes");
      }
      dialog.current.close();
    } catch {
      warn("No se pudo conectar. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }
  const results = items.filter(
    (i) =>
      (!favorites || i.favorite) &&
      (!category || category === i.category) &&
      normalize(
        [
          i.title,
          i.url,
          i.description,
          i.description_en,
          i.category,
          t(i.title),
          t(i.description),
          t(i.category),
        ].join(" "),
      ).includes(normalize(query.trim())),
  );
  if (order === "A–Z")
    results.sort((a, b) => t(a.title).localeCompare(t(b.title), lang));
  if (order === "Más antiguos") results.reverse();
  return (
    <>
      <Header>
        <button
          className="favorites"
          aria-pressed={favorites}
          title={t("Favoritos")}
          aria-label={t("Favoritos")}
          onClick={() => {
            reset();
            toggle(!favorites);
          }}
        >
          <Bookmark fill={favorites ? "currentColor" : "none"} />
          <span>{t("Favoritos")}</span>
        </button>
        {admin ? (
          <>
            <button
              className="signout"
              aria-label={t("Cerrar sesión")}
              title={t("Cerrar sesión")}
              onClick={async () => {
                await logout();
                location.replace("/");
              }}
            >
              <LogOut />
            </button>
            <button
              className="primary"
              aria-label={t("Añadir enlace")}
              disabled={busy}
              onClick={() => open(empty)}
            >
              <Plus />
              {t("Añadir enlace")}
            </button>
          </>
        ) : (
          <a className="primary" href="/login" aria-label={t("Acceder")}>
            <LogIn />
            <span>{t("Acceder")}</span>
          </a>
        )}
      </Header>
      <main>
        <section className="intro">
          <div>
            <h1>
              allinone<span>.</span>
            </h1>
            <p>
              {t(
                "Webs, repositorios y herramientas que voy descubriendo y quiero tener a mano.",
              )}
            </p>
          </div>
          <Folder />
        </section>
        <div className="toolbar">
          <label className="search">
            <Search />
            <input
              ref={input}
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder={t("Buscar enlaces...")}
              aria-label={t("Buscar enlaces")}
            />
            {query ? (
              <button
                aria-label={t("Borrar búsqueda")}
                onClick={() => {
                  search("");
                  input.current.focus();
                }}
              >
                <X />
              </button>
            ) : (
              <kbd>⌘ K</kbd>
            )}
          </label>
          <label className="sort">
            <ArrowDownWideNarrow />
            <span>{t(order)}</span>
            <ChevronDown />
            <select
              aria-label={t("Ordenar")}
              value={order}
              onChange={(e) => sort(e.target.value)}
            >
              {["Más recientes", "Más antiguos", "A–Z"].map((o) => (
                <option key={o} value={o}>
                  {t(o)}
                </option>
              ))}
            </select>
          </label>
          <div className="views">
            {[LayoutGrid, List].map((Icon, n) => (
              <button
                key={n}
                title={t(n ? "Vista de lista" : "Vista de cuadrícula")}
                aria-label={t(n ? "Vista de lista" : "Vista de cuadrícula")}
                aria-pressed={list === !!n}
                onClick={() => view(!!n)}
              >
                <Icon />
              </button>
            ))}
          </div>
        </div>
        <div className="filters">
          {["", ...categories].map((c, n) => {
            const Icon = n ? icons[n - 1] : Layers;
            return (
              <button
                key={c}
                className={n ? "c" + (n - 1) : ""}
                aria-pressed={category === c}
                onClick={() => filter(c)}
              >
                <Icon />
                {t(c || "Todos")}
                {!n && (
                  <small>
                    {items.filter((i) => !favorites || i.favorite).length}
                  </small>
                )}
              </button>
            );
          })}
        </div>
        {storageError && (
          <p role="alert">
            {t(
              "No se puede guardar en este navegador. Los cambios se perderán al recargar.",
            )}
          </p>
        )}
        <section
          className={list ? "cards list" : "cards"}
          aria-label={t("Enlaces")}
        >
          {results.map((item) => {
            const {
              id,
              url,
              title,
              description,
              description_en,

              category: c,
              favorite,
            } = item;
            const Icon = icons[categories.indexOf(c)];

            return (
              <article key={id}>
                <LinkCover url={url} category={c} />
                <button
                  className="save"
                  title={t(
                    favorite ? "Quitar de favoritos" : "Añadir a favoritos",
                  )}
                  aria-label={t("Favorito") + " · " + t(title)}
                  aria-pressed={!!favorite}
                  onClick={() => update(id)}
                >
                  {favorite ? <BookmarkCheck /> : <Bookmark />}
                </button>
                <div className="content">
                  <h2>
                    <a href={url} target="_blank" rel="noopener noreferrer">
                      {t(title)}
                      <ArrowUpRight />
                    </a>
                  </h2>
                  <p>
                    {(lang === "en"
                      ? description_en || t(description)
                      : description) ||
                      description_en ||
                      host(url)}
                  </p>
                  <div className="meta">
                    <button
                      className={"tag c" + categories.indexOf(c)}
                      onClick={() => filter(c)}
                    >
                      <Icon />
                      {t(c)}
                    </button>
                    {admin && (
                      <button
                        disabled={busy}
                        title={t("Editar")}
                        aria-label={t("Editar") + " " + t(title)}
                        onClick={() => open(item)}
                      >
                        <PencilLine />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
        {!links && (
          <p role="alert">
            {t("No se ha podido cargar la colección.")}{" "}
            <a href="/">{t("Volver a intentar")}</a>
          </p>
        )}
        {links && !results.length && (
          <div className="empty">
            <Link2 />
            <h2>
              {t(
                favorites && !items.some((i) => i.favorite)
                  ? "Marca un enlace para verlo en favoritos"
                  : !items.length
                    ? "Aún no hay enlaces publicados"
                    : "No hay enlaces que coincidan",
              )}
            </h2>
            <button onClick={reset}>{t("Ver todos los enlaces")}</button>
          </div>
        )}
      </main>
      {admin && (
        <dialog
          ref={dialog}
          onClose={() => start(empty)}
          aria-labelledby="modal"
          onClick={(e) => {
            if (e.target === dialog.current) dialog.current.close();
          }}
        >
          <form onSubmit={submit}>
            <div className="row">
              <h2 id="modal">
                {t(draft.id ? "Editar enlace" : "Añadir enlace")}
              </h2>
              <button
                type="button"
                aria-label={t("Cerrar")}
                onClick={() => dialog.current.close()}
              >
                <X />
              </button>
            </div>
            {preview && (
              <div className="preview">
                <LinkCover url={preview} category={draft.category} />
                {status && <p role="status">{t(status)}</p>}
              </div>
            )}
            {["url", "title", "category", "description", "description_en"].map(
              (field, n) => {
                const props = {
                  value: draft[field],
                  onChange: (e) => {
                    warn("");
                    change(field, e.target.value);
                  },
                };
                return (
                  <label
                    key={field}
                    className={
                      field.startsWith("description")
                        ? "translation-field"
                        : undefined
                    }
                  >
                    {t(
                      [
                        "URL",
                        "Título",
                        "Categoría",
                        "Descripción en español",
                        "Descripción en inglés",
                      ][n],
                    )}
                    {field === "category" ? (
                      <select {...props}>
                        {categories.map((c) => (
                          <option key={c} value={c}>
                            {t(c)}
                          </option>
                        ))}
                      </select>
                    ) : field.startsWith("description") ? (
                      <textarea
                        {...props}
                        lang={field === "description" ? "es" : "en"}
                        maxLength={320}
                        rows={3}
                        placeholder={t("¿Por qué te interesa?")}
                      />
                    ) : (
                      <input
                        {...props}
                        required={!n}
                        maxLength={n ? 80 : 2048}
                        placeholder={
                          n ? t("Por defecto, el dominio") : "https://..."
                        }
                      />
                    )}
                  </label>
                );
              },
            )}
            {error && <p role="alert">{t(error)}</p>}
            <div className="row">
              {draft.id && (
                <>
                  <button
                    type="button"
                    className="delete"
                    disabled={busy}
                    aria-label={t(removing ? "Confirmar" : "Eliminar enlace")}
                    onClick={() => {
                      if (removing) {
                        save("delete");
                      } else confirmRemove(true);
                    }}
                  >
                    <Trash2 />
                    {removing && t("Confirmar")}
                  </button>
                  {!removing && (
                    <button
                      type="button"
                      title={t(copied ? "Enlace copiado" : "Copiar enlace")}
                      aria-label={t(
                        copied ? "Enlace copiado" : "Copiar enlace",
                      )}
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(draft.url);
                          copy(true);
                        } catch {
                          warn("Copia la dirección desde el campo URL.");
                        }
                      }}
                    >
                      {copied ? <Check /> : <Copy />}
                    </button>
                  )}
                </>
              )}
              <button className="primary" disabled={busy || loading}>
                {busy || loading ? <LoaderCircle className="spin" /> : <Save />}
                {t(draft.id ? "Guardar cambios" : "Guardar enlace")}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}
