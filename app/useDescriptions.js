import { useEffect, useState } from "react";

export function useDescriptions(fields, changed, result) {
  const [response, setResponse] = useState(null);
  const manualES = changed.description;
  const manualEN = changed.description_en;
  const source = manualES ? "es" : manualEN ? "en" : "auto";
  const text =
    (manualES
      ? fields.description
      : manualEN
        ? fields.description_en
        : result?.description
    )?.trim() || "";
  // Never regenerate an existing pair or overwrite two manually edited fields.
  const shouldTranslate = !fields.id && text && !(manualES && manualEN);
  const key = shouldTranslate ? JSON.stringify({ text, source }) : null;
  const pair = key && response?.key === key ? response : null;
  useEffect(() => {
    if (!key) return;
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(
      async () => {
        try {
          const res = await fetch("/api/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: key,
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(90000),
            ]),
          });
          if (!res.ok) throw Error();
          const data = await res.json();
          if (active) setResponse({ key, ...data });
        } catch {
          if (active) setResponse({ key, failed: true });
        }
      },
      source === "auto" ? 0 : 650,
    );
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [key, source]);
  const translating = !!key && !pair;
  let message = "";
  if (translating) message = "Traduciendo descripción…";
  else if (pair?.failed)
    message = "No se pudo traducir. Revisa las dos descripciones.";
  else if (pair?.truncated)
    message = "Traducción recortada. Revísala antes de guardar.";
  return {
    pair: {
      description:
        manualES || fields.id
          ? fields.description
          : (pair?.description ??
            (pair?.failed && source === "auto" ? text : "")),
      description_en:
        manualEN || fields.id
          ? fields.description_en || ""
          : (pair?.description_en ?? ""),
    },
    translating,
    message,
  };
}
