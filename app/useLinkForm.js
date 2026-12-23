import { privateUrl } from "../extension/links.mjs";
import { suggestCategory } from "./classify.mjs";
import { useDescriptions } from "./useDescriptions";
import { useEffect, useState } from "react";
import { fetchRepository, repository } from "./github.mjs";
import { categories } from "./resources";

function webAddress(raw) {
  const value = raw.trim();
  if (!value) return null;
  try {
    const url = new URL(
      /^[a-z][\w+.-]*:/i.test(value) ? value : "https://" + value,
    );
    if (
      !["https:", "http:"].includes(url.protocol) ||
      !url.hostname.includes(".") ||
      url.username ||
      url.password
    )
      return null;
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

async function fetchPage(url, signal) {
  const response = await fetch("/api/metadata", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
    signal,
  });
  if (!response.ok) throw Error();
  return response.json();
}

export const empty = {
  url: "",
  title: "",
  description: "",
  description_en: "",
  category: categories[0],
};

export function useLinkForm(library = false) {
  const [fields, setFields] = useState(empty);
  const [changed, setChanged] = useState({});
  const [metadata, setMetadata] = useState(null);
  const repo = repository(fields.url);
  const address = webAddress(fields.url);
  const allowed = !library || (address && privateUrl(address.href));
  const lookup =
    !fields.id &&
    allowed &&
    (repo?.path || (library ? allowed : address?.href));
  const fromGithub = !!repo;
  const result = lookup && metadata?.path === lookup ? metadata : null;
  const loading = Boolean(lookup && !result);
  useEffect(() => {
    if (!lookup) return;
    const controller = new AbortController();
    let timeout,
      active = true;
    const timer = setTimeout(async () => {
      timeout = setTimeout(() => controller.abort(), 6000);
      try {
        const data = await (fromGithub ? fetchRepository : fetchPage)(
          lookup,
          controller.signal,
        );
        if (active) setMetadata({ path: lookup, ...data });
      } catch {
        if (active) setMetadata({ path: lookup, failed: true });
      } finally {
        clearTimeout(timeout);
      }
    }, 400);
    return () => {
      active = false;
      clearTimeout(timer);
      clearTimeout(timeout);
      controller.abort();
    };
  }, [lookup, fromGithub]);

  function start(item) {
    setFields(item);
    setChanged({});
    setMetadata(null);
  }
  function change(key, value) {
    setFields((prev) => ({ ...prev, [key]: value }));
    setChanged((prev) => ({ ...prev, [key]: true }));
  }
  // Keep user inputs independent of network responses, even while typing.
  const { pair, translating, message } = useDescriptions(
    fields,
    changed,
    result,
  );
  const draft = { ...fields, ...pair };
  let status =
    library && address && !allowed ? "Enlace privado o no compatible." : "";
  if (lookup) {
    if (!changed.title)
      draft.title =
        result?.title ||
        (repo?.name || address.hostname.replace(/^www[.]/, "")).slice(0, 80);
    if (!changed.category)
      draft.category = suggestCategory(
        address.href,
        draft.title,
        result?.description || draft.description || draft.description_en,
      );
    if (loading) status = repo ? "Consultando GitHub…" : "Consultando la web…";
    else if (!repo && (result.failed || (!result.title && !result.description)))
      status = "No se pudieron leer los datos. Puedes completarlos a mano.";
    else if (!repo && !result.description)
      status = "La web no incluye descripción. Puedes añadir una.";
    else if (!repo && !result.title)
      status = "Se ha usado el dominio como título.";
    else if (result.failed)
      status =
        "No se pudo consultar GitHub. Puedes completar los datos a mano.";
    else if (!result.description)
      status = "Este repositorio no tiene descripción. Puedes añadir una.";
    else if (result.truncated)
      status =
        "Texto recortado al límite del formulario. Revísalo antes de guardar.";
    else
      status = repo ? "Datos de GitHub cargados." : "Datos de la web cargados.";
  }
  return {
    dirty: Object.keys(changed).length > 0,
    start,
    change,
    draft,
    loading: loading || translating,
    status: message || status,
    preview: address?.href,
  };
}
