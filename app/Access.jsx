"use client";
import { useLanguage } from "./Language";
import { useEffect, useRef, useState } from "react";
import {
  Mail,
  LogIn,
  ArrowRight,
  Eye,
  EyeOff,
  MailCheck,
  KeyRound,
  LockKeyhole,
  LoaderCircle,
  Send,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import Folder from "./Folder";
import { Preferences } from "./Header";
import { login, setOwnerPassword, requestReset } from "./actions";

function Password({ repeat = false, signup = false }) {
  const { t } = useLanguage();
  const [visible, show] = useState(false);
  const name = repeat ? "repeat" : "password";
  return (
    <div className="password">
      <label htmlFor={name}>
        {t(
          repeat
            ? "Repite la contraseña"
            : signup
              ? "Nueva contraseña"
              : "Contraseña",
        )}
      </label>
      <div>
        <LockKeyhole />
        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          required
          minLength={signup ? 14 : 1}
          maxLength={signup ? 72 : 1024}
          autoComplete={signup ? "new-password" : "current-password"}
          placeholder={t(signup ? "Mínimo 14 caracteres" : "Tu contraseña")}
        />
        <button
          type="button"
          aria-label={t(
            (visible ? "Ocultar" : "Mostrar") +
              (repeat ? " confirmación" : " contraseña"),
          )}
          onClick={() => show(!visible)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </button>
      </div>
    </div>
  );
}

export default function Access({ signup = false, recovery = false }) {
  const { t } = useLanguage();
  const signingIn = !signup && !recovery;
  const [sent, setSent] = useState(false);
  const token = useRef("");
  const [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [error, warn] = useState(""),
    [done, finish] = useState(false);
  useEffect(() => {
    if (signingIn) return;
    const params = new URLSearchParams(location.hash.slice(1));
    if (!params.has("access_token") && !params.has("error")) return;
    history.replaceState(history.state, "", location.pathname);
    const validFlow = recovery
      ? params.get("type") === "recovery"
      : ["signup", "invite"].includes(params.get("type"));
    token.current =
      validFlow && !params.has("error") ? params.get("access_token") || "" : "";
    if (!token.current) warn("El enlace ha caducado o ya se ha utilizado.");
    setReady(!!token.current);
  }, [recovery, signingIn]);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const password = data.get("password");
    warn("");
    setBusy(true);
    try {
      if (recovery && !ready) {
        if (await requestReset(data.get("email"))) {
          form.reset();
          setSent(true);
        } else
          warn(
            "No se pudo solicitar el enlace. Comprueba el correo o vuelve a intentarlo más tarde.",
          );
        return;
      }
      if (signingIn) {
        if (await login(data)) location.replace("/");
        else
          warn(
            "No se pudo iniciar sesión. Revisa tus datos o inténtalo más tarde.",
          );
        return;
      }
      if (!ready || !token.current) return;
      if (password !== data.get("repeat"))
        return warn("Las contraseñas no coinciden.");
      if (Array.from(password.trim()).length < 14)
        return warn("Mínimo 14 caracteres");
      if (new TextEncoder().encode(password).length > 72)
        return warn(
          "La contraseña supera el límite de 72 bytes. Usa menos caracteres.",
        );
      if (!(await setOwnerPassword(token.current, password)))
        return warn(
          "No se pudo guardar la contraseña. Comprueba que el enlace siga vigente.",
        );
      token.current = "";
      form.reset();
      finish(true);
    } catch {
      warn("No se pudo conectar. Inténtalo otra vez.");
    } finally {
      setBusy(false);
    }
  }
  let title = "Iniciar sesión";
  let description = "Accede para gestionar los enlaces de allinone.";
  if (signup) {
    title = "Completa tu registro";
    description = ready
      ? "Crea una contraseña para tu cuenta."
      : "El registro está reservado a la persona que administra la colección.";
  }
  if (recovery) {
    title = ready ? "Nueva contraseña" : "Restablecer contraseña";
    description = ready
      ? "Elige una contraseña distinta de la anterior."
      : sent
        ? "Hemos recibido tu solicitud."
        : "Introduce el correo de tu cuenta para recibir un enlace de recuperación.";
  }
  if (done) {
    title = recovery ? "Contraseña actualizada" : "Cuenta activada";
    description = "Ya puedes acceder con tu nueva contraseña.";
  }
  return (
    <>
      <div className="access-tools">
        <Preferences />
      </div>{" "}
      <main className="access">
        <div className="access-art">
          <Folder />
          <a href="/" aria-label={t("Volver a la colección")}>
            <p>
              allinone<span>.</span>
            </p>
          </a>
        </div>
        <section>
          <h1>{t(title)}</h1>
          <p>{t(description)}</p>
          {sent && (
            <div className="invite" role="status">
              <MailCheck />
              <div>
                <strong>{t("Revisa tu correo")}</strong>
                <p>
                  {t(
                    "Si la dirección está registrada, recibirás un enlace para elegir tu nueva contraseña. Revisa también la carpeta de spam.",
                  )}
                </p>
              </div>
            </div>
          )}
          {signup && !ready && (
            <div className="invite">
              <MailCheck />
              <div>
                <strong>{t("Revisa tu correo")}</strong>
                <p>
                  {t(
                    "Abre el enlace de invitación para verificar tu dirección y elegir una contraseña.",
                  )}
                </p>
              </div>
            </div>
          )}
          {(!signup || ready) && !done && !sent && (
            <form method="post" onSubmit={submit}>
              {!ready && (
                <label className="email-field">
                  {t("Correo electrónico")}
                  <span>
                    <Mail />
                    <input
                      name="email"
                      type="email"
                      autoComplete="username"
                      required
                      maxLength={254}
                      placeholder={t("tu@correo.com")}
                    />
                  </span>
                </label>
              )}
              {(signingIn || ready) && <Password signup={ready} />}
              {ready && <Password signup repeat />}
              {signingIn && (
                <a className="forgot" href="/reset-password">
                  <KeyRound />
                  {t("He olvidado mi contraseña")}
                </a>
              )}
              <button className="primary" disabled={busy} aria-busy={busy}>
                {t(
                  busy
                    ? "Comprobando…"
                    : ready
                      ? "Guardar contraseña"
                      : recovery
                        ? "Enviar enlace"
                        : "Iniciar sesión",
                )}
                {busy ? (
                  <LoaderCircle className="spin" />
                ) : ready ? (
                  <ShieldCheck />
                ) : recovery ? (
                  <Send />
                ) : (
                  <ArrowRight />
                )}
              </button>
            </form>
          )}
          {error && <p role="alert">{t(error)}</p>}
          <div className={signingIn ? "switch" : "switch actions"}>
            {!signingIn ? (
              <>
                {sent && (
                  <button
                    type="button"
                    className="retry"
                    onClick={() => setSent(false)}
                  >
                    <Mail />
                    {t("Usar otro correo")}
                  </button>
                )}
                {ready && error && recovery && (
                  <a className="retry" href="/reset-password">
                    {t("Solicitar otro enlace")}
                  </a>
                )}
                <a className="login-action" href="/login">
                  <LogIn />
                  {t("Iniciar sesión")}
                </a>
              </>
            ) : (
              <>
                {t("¿Tienes una invitación?")}{" "}
                <a href="/signup">
                  <Ticket />
                  {t("Completar registro")}
                </a>
              </>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
