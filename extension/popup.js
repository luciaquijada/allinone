const title = document.querySelector("h1"),
  detail = document.querySelector("p"),
  button = document.querySelector("button"),
  link = document.querySelector("a");
const en = chrome.i18n.getUILanguage().startsWith("en");
const t = (es, english) => (en ? english : es);
document.documentElement.lang = en ? "en" : "es";
link.textContent = t("Mi biblioteca ↗", "My library ↗");
function show(text, body) {
  title.textContent = text;
  detail.textContent = body;
}
async function save(undo) {
  button.hidden = true;
  show(t("Guardando…", "Saving…"), "");
  const res = await chrome.runtime.sendMessage({ undo }).catch(() => null);
  if (res?.status === 401) {
    show(
      t("Inicia sesión", "Sign in"),
      t(
        "Entra en allinone y vuelve a pulsar la extensión.",
        "Sign in to allinone and click the extension again.",
      ),
    );
    link.textContent = t("Acceder ↗", "Sign in ↗");
  } else if (res?.status === 422) {
    show(
      t("Página no compatible", "Unsupported page"),
      t(
        "Abre una web, un artículo o un repositorio sin credenciales en la URL.",
        "Open a website, article or repository without credentials in the URL.",
      ),
    );
  } else if (res?.status === 201) {
    show(
      t("Guardado en privado", "Saved privately"),
      t(
        "Solo tú puedes verlo. Estamos completando la ficha.",
        "Only you can see it. We’re filling in the details.",
      ),
    );
    button.textContent = t("Deshacer", "Undo");
    button.hidden = false;
    button.onclick = () => save(res.id);
    setTimeout(() => (button.hidden = true), 45000);
  } else if (res?.status === 200) {
    show(
      undo
        ? t("Guardado deshecho", "Save undone")
        : t("Ya está en tu biblioteca", "Already in your library"),
      t("La portada no ha cambiado.", "The public collection is unchanged."),
    );
  } else {
    show(
      t("No se pudo confirmar", "Could not confirm"),
      t(
        "Revisa tu biblioteca o vuelve a intentarlo.",
        "Check your library or try again.",
      ),
    );
    button.hidden = false;
    button.textContent = t("Reintentar", "Retry");
    button.onclick = () => save(undo);
  }
}
save();
