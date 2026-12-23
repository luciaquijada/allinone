"use client";
import { SocialIntro, SocialNav } from "./Social";
import { useRouter } from "next/navigation";
import { useLanguage } from "./Language";
import { useEffect, useRef, useState } from "react";
import {
  BookmarkPlus,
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
  LockKeyhole,
  LogOut,
  Plus,
  Search,
  LayoutGrid,
  List,
  Globe,
  CodeXml,
  Wrench,
  Palette,
  Sparkles,
  BookOpen,
  Layers,
  ArrowUpRight,
  ArrowDownWideNarrow,
  ChevronDown,
  Ellipsis,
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
const icons = [Globe, CodeXml, Wrench, Palette, Sparkles, BookOpen];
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

export default function Collection({
  links,
  admin,
  library = false,
  signedIn = false,
  social = null,
  profile = null,
}) {
  const { t, lang } = useLanguage();
  const router = useRouter();
  useEffect(() => {
    if (!library) return;
    const refresh = () => {
      if (document.visibilityState === "visible" && !dialog.current?.open)
        router.refresh();
    };
    window.addEventListener("focus", refresh);
    const interval = links?.some((i) => i.pending)
      ? setInterval(() => {
          if (
            links.some(
              (i) =>
                i.pending && Date.now() - Date.parse(i.created_at) < 100000,
            )
          )
            refresh();
        }, 5000)
      : null;
    return () => {
      window.removeEventListener("focus", refresh);
      clearInterval(interval);
    };
  }, [library, links, router]);
  const editable = library || admin;
  const [notice, notify] = useState("");
  const [visibility, showVisibility] = useState("");
  const [folder, choose] = useState("");
  const [publishing, publish] = useState(false);
  const folders = [
    ...new Set((links || []).map((i) => i.folder).filter(Boolean)),
  ].sort();
  const [marks, setMarks] = useState([]);
  const [busy, setBusy] = useState(false);

  const items = (links ?? []).map((item) => ({
    ...item,
    favorite: library ? item.favorite : marks.includes(item.id),
  }));
  const [query, search] = useState("");
  const [category, filter] = useState("");
  const [favorites, toggle] = useState(false);
  const [list, view] = useState(false);
  const [order, sort] = useState("Más recientes");
  const { draft, start, change, loading, status, preview, dirty } =
    useLinkForm(library);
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
    if (!library) read();
    window.addEventListener("keydown", shortcut);
    if (!library) window.addEventListener("storage", read);
    return () => {
      window.removeEventListener("keydown", shortcut);
      window.removeEventListener("storage", read);
    };
  }, []);
  async function quick(mode, item) {
    if (busy) return;
    setBusy(true);
    try {
      const favorite = mode === "update";
      const message = await mutate(
        mode,
        favorite ? item.id : null,
        favorite ? { favorite: !item.favorite } : item,
        true,
      );
      notify(message || (favorite ? "" : "Guardado en tu biblioteca privada."));
    } catch {
      notify("No se pudo conectar. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }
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
    publish(false);
    notify("");
    start(item);
    warn("");
    confirmRemove(false);
    copy(false);
    dialog.current.showModal();
  }
  function reset() {
    search("");
    filter("");
    showVisibility("");
    choose("");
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
      !publishing &&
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
    if (publishing) {
      const { title, url, category, description, description_en } = resource;
      return save(
        "insert",
        { title, url, category, description, description_en },
        false,
      );
    }
    save(draft.id ? "update" : "insert", resource);
  }
  async function save(mode, fields, privateSave = library) {
    setBusy(true);
    try {
      const message = await mutate(mode, draft.id, fields, privateSave);
      if (message) return warn(message);
      if (publishing) notify("Publicado en portada.");
      else if (mode === "insert") {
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
      (!visibility || (visibility === "public") === !!i.is_public) &&
      (!folder || folder === i.folder) &&
      (!category || category === i.category) &&
      normalize(
        [
          i.title,
          i.url,
          i.tags,
          i.note,
          i.folder,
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
          aria-label={t("Favoritos")}
          onClick={() => {
            reset();
            toggle(!favorites);
          }}
        >
          <Bookmark fill={favorites ? "currentColor" : "none"} />
          <span>{t("Favoritos")}</span>
        </button>
        {signedIn ? (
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
            {editable && (
              <button
                className="primary"
                aria-label={t("Añadir enlace")}
                disabled={busy}
                onClick={() => open(empty)}
              >
                <Plus />
                {t("Añadir enlace")}
              </button>
            )}
          </>
        ) : (
          <a className="primary" href="/login">
            <LockKeyhole />
            {t("Acceder")}
          </a>
        )}
      </Header>
      <main>
        <SocialNav signedIn={signedIn} />
        {social ? (
          <SocialIntro social={social} signedIn={signedIn} />
        ) : (
          <section className={library ? "intro private-intro" : "intro"}>
            <div>
              <h1>
                {library ? t("Biblioteca") : "allinone"}
                <span>.</span>
              </h1>
              <p>
                {t(
                  library
                    ? "Tus enlaces son privados hasta que los compartes en tu perfil."
                    : "Webs, repositorios y herramientas que voy descubriendo y quiero tener a mano.",
                )}
              </p>
            </div>
            <Folder />
          </section>
        )}
        {library && (
          <div className="library-tools">
            <label>
              <LockKeyhole />
              {t("Colección")}
              <select value={folder} onChange={(e) => choose(e.target.value)}>
                <option value="">{t("Todas las colecciones")}</option>
                {folders.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
            <label>
              {t("Visibilidad")}
              <select
                value={visibility}
                onChange={(e) => showVisibility(e.target.value)}
              >
                <option value="">{t("Todos")}</option>
                <option value="private">{t("Privado")}</option>
                <option value="public">{t("Público")}</option>
              </select>
            </label>
            <a download href="/allinone-chrome.zip">
              {t("Descargar extensión de Chrome")}
            </a>
          </div>
        )}
        {notice && (
          <p className="library-notice" role="status">
            {t(notice)}
          </p>
        )}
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
                  aria-label={t("Favorito") + " · " + t(title)}
                  aria-pressed={!!favorite}
                  onClick={() => (library ? quick("update", item) : update(id))}
                >
                  <Bookmark fill={favorite ? "currentColor" : "none"} />
                </button>
                <div className="content">
                  {social?.following && (
                    <a className="author" href={"/u/" + item.handle}>
                      @{item.handle}
                    </a>
                  )}
                  {library && (
                    <span className="visibility">
                      {item.is_public ? <Globe /> : <LockKeyhole />}
                      {t(item.is_public ? "Público" : "Privado")}
                    </span>
                  )}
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
                  {library && (item.folder || item.tags) && (
                    <small className="library-label">
                      {[item.folder, item.tags].filter(Boolean).join(" · ")}
                    </small>
                  )}
                  <div className="meta">
                    <button
                      className={"tag c" + categories.indexOf(c)}
                      onClick={() => filter(c)}
                    >
                      <Icon />
                      {t(c)}
                    </button>
                    {signedIn && !library && (
                      <button
                        className="to-library"
                        disabled={busy}
                        title={t("Guardar en mi biblioteca")}
                        aria-label={
                          t("Guardar en mi biblioteca") + " · " + title
                        }
                        onClick={() => quick("insert", item)}
                      >
                        <BookmarkPlus />
                      </button>
                    )}
                    {editable && (
                      <button
                        disabled={busy}
                        aria-label={t("Editar") + " " + t(title)}
                        onClick={() => open(item)}
                      >
                        <Ellipsis />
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
            <a href={social ? "" : library ? "/library" : "/"}>
              {t("Volver a intentar")}
            </a>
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
                    ? social?.following
                      ? "Aún no hay enlaces de personas que sigues"
                      : library
                        ? "Tu biblioteca está vacía"
                        : "Aún no hay enlaces publicados"
                    : "No hay enlaces que coincidan",
              )}
            </h2>
            {social && !items.length ? (
              <a className="social-button" href="/community">
                {t("Descubrir personas")}
              </a>
            ) : library && !items.length ? (
              <button onClick={() => open(empty)}>{t("Añadir enlace")}</button>
            ) : (
              <button onClick={reset}>{t("Ver todos los enlaces")}</button>
            )}
          </div>
        )}
      </main>
      {editable && (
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
                {t(
                  publishing
                    ? "Publicar en portada"
                    : draft.id
                      ? "Editar enlace"
                      : "Añadir enlace",
                )}
              </h2>
              <button
                type="button"
                aria-label={t("Cerrar")}
                onClick={() => dialog.current.close()}
              >
                <X />
              </button>
            </div>
            <p className="audience">
              {t(
                library && !publishing
                  ? draft.is_public
                    ? "Público · Visible en tu perfil"
                    : "Privado · Solo tú"
                  : publishing
                    ? "Se publicarán estos campos. Tus notas, etiquetas y colección seguirán siendo privadas."
                    : "Portada · Visible para todo el mundo",
              )}
            </p>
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
            {library && !publishing && (
              <>
                <label>
                  {t("Colección")}
                  <input
                    list="folders"
                    maxLength={60}
                    value={draft.folder || ""}
                    placeholder={t("Elige o crea una colección")}
                    onChange={(e) => change("folder", e.target.value)}
                  />
                </label>
                <datalist id="folders">
                  {folders.map((f) => (
                    <option key={f} value={f} />
                  ))}
                </datalist>
                <label>
                  {t("Etiquetas")}
                  <input
                    maxLength={180}
                    value={draft.tags || ""}
                    placeholder={t("Separadas por comas")}
                    onChange={(e) => change("tags", e.target.value)}
                  />
                </label>
                <label>
                  {t("Nota privada")}
                  <textarea
                    rows={3}
                    maxLength={2000}
                    value={draft.note || ""}
                    onChange={(e) => change("note", e.target.value)}
                  />
                </label>
                {profile ? (
                  <label className="share-field">
                    <input
                      type="checkbox"
                      checked={!!draft.is_public}
                      onChange={(e) => change("is_public", e.target.checked)}
                    />
                    <span>
                      {t("Mostrar en mi perfil público")}
                      <small>
                        {t(
                          "Solo se comparten el enlace, título, categoría y descripciones. Al desmarcarlo se retira del perfil y de Siguiendo.",
                        )}
                      </small>
                    </span>
                  </label>
                ) : (
                  <a
                    className="publish-review"
                    href="/profile"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("Crea tu perfil antes de publicar.")}
                  </a>
                )}
                {admin && draft.id && !dirty && !removing && (
                  <button
                    type="button"
                    className="publish-review"
                    onClick={() => {
                      warn("");
                      publish(true);
                      dialog.current.scrollTop = 0;
                    }}
                  >
                    {t("Revisar para publicar en portada")}
                  </button>
                )}
              </>
            )}
            {error && <p role="alert">{t(error)}</p>}
            <div className="row">
              {publishing && (
                <button
                  type="button"
                  onClick={() => {
                    warn("");
                    publish(false);
                  }}
                >
                  {t("Volver")}
                </button>
              )}
              {draft.id && !publishing && (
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
                      aria-label={t("Copiar enlace")}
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
                {t(
                  publishing || (!library && !draft.id)
                    ? "Publicar en portada"
                    : draft.id
                      ? "Guardar cambios"
                      : "Guardar enlace",
                )}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}
