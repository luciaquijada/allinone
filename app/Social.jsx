"use client";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  LogOut,
  UserRound,
  UsersRound,
  Radio,
  Library,
  Home,
  Search,
  UserPlus,
  UserCheck,
  PenLine,
  ArrowRight,
} from "lucide-react";
import { useLanguage } from "./Language";
import { editProfile, followUser } from "./social";
import { logout } from "./actions";
import Header from "./Header";

export function SocialNav({ signedIn }) {
  const { t } = useLanguage();
  const path = usePathname();
  const tabs = [
    ["/", "Portada", Home],
    ["/community", "Comunidad", UsersRound],
    ...(signedIn
      ? [
          ["/library", "Biblioteca", Library],
          ["/following", "Siguiendo", Radio],
          ["/profile", "Mi perfil", UserRound],
        ]
      : [["/signup", "Crear cuenta", UserPlus]]),
  ];
  return (
    <div role="navigation" aria-label={t("Secciones")} className="social-nav">
      {tabs.map(([url, label, Icon]) => (
        <a
          key={url}
          aria-label={t(label)}
          title={t(label)}
          href={url}
          aria-current={path === url ? "page" : undefined}
        >
          <Icon />
          <span>{t(label)}</span>
        </a>
      ))}
    </div>
  );
}

function SocialShell({ children, signedIn }) {
  const { t } = useLanguage();
  return (
    <>
      <Header>
        {signedIn ? (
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
        ) : (
          <a className="primary" href="/login">
            {t("Acceder")}
          </a>
        )}
      </Header>
      <main>
        <SocialNav signedIn={signedIn} />
        {children}
      </main>
    </>
  );
}
function Avatar({ person }) {
  return (
    <span className="avatar" aria-hidden="true">
      {Array.from(person.display_name.trim())[0]?.toUpperCase()}
    </span>
  );
}
function Follow({ person, me, signedIn, subscribed }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [waiting, set] = useState(false),
    [error, warn] = useState(false);
  if (person.user_id === me?.user_id)
    return (
      <a className="social-button" href="/profile">
        <PenLine />
        {t("Editar perfil")}
      </a>
    );
  if (!me)
    return (
      <a className="social-button" href={signedIn ? "/profile" : "/login"}>
        <UserPlus />
        {t(signedIn ? "Crear perfil para seguir" : "Acceder para seguir")}
      </a>
    );
  async function toggle() {
    set(true);
    warn(false);
    try {
      if (!(await followUser(person.user_id, !subscribed))) warn(true);
      else router.refresh();
    } catch {
      warn(true);
    } finally {
      set(false);
    }
  }
  return (
    <div>
      <button
        className="social-button"
        aria-pressed={subscribed}
        disabled={waiting}
        onClick={toggle}
      >
        {subscribed ? <UserCheck /> : <UserPlus />}
        {t(subscribed ? "Dejar de seguir" : "Seguir")}
      </button>
      {error && (
        <p role="alert">{t("No se pudo actualizar. Inténtalo otra vez.")}</p>
      )}
    </div>
  );
}
export function SocialIntro({ social, signedIn }) {
  const { t } = useLanguage();
  if (social.following)
    return (
      <section className="social-intro">
        <div>
          <h1>
            {t("Siguiendo")}
            <span>.</span>
          </h1>
          <p>{t("Enlaces públicos de las personas que sigues.")}</p>
        </div>
        <a href="/community" className="social-button">
          {t("Descubrir personas")}
          <ArrowRight />
        </a>
      </section>
    );
  const p = social.person;
  return (
    <section className="social-intro">
      <Avatar person={p} />
      <div className="identity">
        <h1>{p.display_name}</h1>
        <strong>@{p.handle}</strong>
        {p.bio && <p>{p.bio}</p>}
      </div>
      <Follow {...social} signedIn={signedIn} />
    </section>
  );
}
export function Directory({ signedIn, me, people, q, page, more }) {
  const { t } = useLanguage();
  const url = (n) => "/community?q=" + encodeURIComponent(q) + "&page=" + n;
  return (
    <SocialShell signedIn={signedIn}>
      <section className="social-intro">
        <div>
          <h1>
            {t("Comunidad")}
            <span>.</span>
          </h1>
          <p>{t("Descubre personas y los enlaces que comparten.")}</p>
        </div>
      </section>
      <form className="people-search" action="/community">
        <input
          name="q"
          maxLength={48}
          defaultValue={q}
          aria-label={t("Buscar perfiles")}
          placeholder={t("Nombre o alias")}
        />
        <button className="primary">
          <Search />
          {t("Buscar")}
        </button>
      </form>
      <div className="people">
        {people.map((p) => (
          <section key={p.user_id}>
            <a className="person" href={"/u/" + p.handle}>
              <Avatar person={p} />
              <div>
                <h2>{p.display_name}</h2>
                <strong>@{p.handle}</strong>
              </div>
            </a>
            {p.bio && <p>{p.bio}</p>}
            <Follow
              person={p}
              me={me}
              signedIn={signedIn}
              subscribed={p.subscribed}
            />
          </section>
        ))}
      </div>
      {!people.length && (
        <p className="social-empty">{t("No hay perfiles que coincidan.")}</p>
      )}
      <div className="pager">
        {page > 1 && <a href={url(page - 1)}>{t("Anterior")}</a>}
        {more && <a href={url(page + 1)}>{t("Siguiente")}</a>}
      </div>
    </SocialShell>
  );
}
export function ProfileEditor({ profile }) {
  const { t } = useLanguage();
  const [busy, set] = useState(false),
    [error, warn] = useState("");
  async function submit(e) {
    e.preventDefault();
    set(true);
    warn("");
    const form = new FormData(e.currentTarget);
    try {
      const msg = await editProfile(form);
      if (msg) warn(msg);
      else
        location.assign(
          "/u/" + encodeURIComponent(form.get("handle").trim().toLowerCase()),
        );
    } catch {
      warn("No se pudo conectar. Inténtalo de nuevo.");
    } finally {
      set(false);
    }
  }
  return (
    <SocialShell signedIn>
      <section className="social-intro">
        <div>
          <h1>
            {t("Mi perfil")}
            <span>.</span>
          </h1>
          <p>
            {t(
              "Tu nombre, alias y biografía son públicos. Tu correo y tus notas son privados.",
            )}
          </p>
        </div>
        {profile && (
          <a className="social-button" href={"/u/" + profile.handle}>
            {t("Ver perfil")}
            <ArrowRight />
          </a>
        )}
      </section>
      <form className="edit-profile" onSubmit={submit} method="post">
        <label>
          {t("Nombre público")}
          <input
            name="display_name"
            required
            maxLength={48}
            defaultValue={profile?.display_name}
            autoComplete="nickname"
          />
        </label>
        <label>
          {t("Alias")}
          <input
            name="handle"
            required
            pattern="[a-zA-Z0-9][a-zA-Z0-9_]{2,23}"
            maxLength={24}
            defaultValue={profile?.handle}
            autoCapitalize="none"
            spellCheck={false}
          />
          <span>
            {t(
              "De 3 a 24 letras, números o guiones bajos. Empieza por una letra o un número.",
            )}
          </span>
        </label>
        <label>
          {t("Biografía")}
          <textarea
            name="bio"
            maxLength={180}
            defaultValue={profile?.bio}
            rows={3}
          />
        </label>
        {error && <p role="alert">{t(error)}</p>}
        <button disabled={busy} className="primary">
          {t(profile ? "Guardar cambios" : "Crear perfil público")}
        </button>
      </form>
    </SocialShell>
  );
}
