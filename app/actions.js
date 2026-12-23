"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { privateUrl } from "../extension/links.mjs";
import { accountClient, client, ownerClient, sessionName } from "./database";
import { categories } from "./resources";

export async function login(form) {
  const email = form.get("email"),
    password = form.get("password");
  const db = client();
  if (
    !db ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    email.length > 254 ||
    !password ||
    password.length > 1024
  )
    return false;
  const { data, error } = await db.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error || !data.session) return false;
  if (!(await accountClient(data.session.access_token))) {
    await db.auth.signOut({ scope: "local" });
    return false;
  }
  const jar = await cookies();
  jar.set(sessionName, data.session.access_token, {
    path: "/",
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: Math.min(data.session.expires_in, 3600),
  });
  return true;
}
export async function logout() {
  const jar = await cookies();
  const token = jar.get(sessionName)?.value;
  jar.delete(sessionName);
  if (token) await client()?.auth.admin.signOut(token, "local");
}
export async function mutate(mode, id, fields, library = false) {
  const db = library ? await accountClient() : await ownerClient();
  if (!db) return "Acceso denegado. Vuelve a iniciar sesión.";
  if (
    !["insert", "update", "delete"].includes(mode) ||
    (mode !== "insert" &&
      (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)))
  )
    return "Operación no válida.";
  const table = db.from(library ? "allinone_saves" : "allinone_links");
  let request;
  if (
    library &&
    mode === "update" &&
    typeof fields?.favorite === "boolean" &&
    Object.keys(fields).length === 1
  ) {
    request = table.update({ favorite: fields.favorite }).eq("id", id);
  } else if (mode === "delete") request = table.delete().eq("id", id);
  else {
    const {
      title,
      url,
      description,
      description_en = "",
      category,
    } = fields ?? {};
    if (
      ![title, url, description, description_en, category].every(
        (v) => typeof v === "string",
      ) ||
      !categories.includes(category) ||
      !title.trim() ||
      title.length > 80 ||
      description.length > 320 ||
      description_en.length > 320 ||
      url.length > 2048 ||
      !URL.canParse(url)
    )
      return "Revisa los datos del enlace.";
    const link = new URL(url);
    if (
      !["http:", "https:"].includes(link.protocol) ||
      link.username ||
      link.password ||
      !link.hostname.includes(".")
    )
      return "Dirección no válida.";
    const row = {
      title: title.trim(),
      description: description.trim(),
      description_en: description_en.trim(),
      category,
      url: link.href,
    };
    if (library) {
      row.url = privateUrl(row.url);
      if (!row.url) return "Enlace privado o no compatible.";
      for (const [key, limit] of [
        ["folder", 60],
        ["tags", 180],
        ["note", 2000],
      ]) {
        const value = fields[key] ?? "";
        if (typeof value !== "string" || value.length > limit)
          return "Revisa los datos del enlace.";
        row[key] = value.trim();
      }
      row.pending = false;
      row.is_public = fields.is_public === true;
    }
    request =
      mode === "insert" ? table.insert(row) : table.update(row).eq("id", id);
  }
  const { error } = await request.select("id").single();
  if (error?.code === "23503" && library)
    return "Crea tu perfil antes de publicar.";
  if (error)
    return error.code === "23505"
      ? "Este enlace ya está en la colección."
      : "No se pudo guardar el cambio. Recarga e inténtalo de nuevo.";
  revalidatePath(library ? "/library" : "/");
  return null;
}

// Supabase returns a short-lived access token after email verification.
// Authorize the confirmed account before accepting any password change.
export async function setAccountPassword(token, password) {
  if (
    typeof token !== "string" ||
    !token ||
    token.length > 8192 ||
    typeof password !== "string" ||
    password.length < 14 ||
    Buffer.byteLength(password, "utf8") > 72
  )
    return false;
  if (!(await accountClient(token))) return false;
  const response = await fetch(process.env.SUPABASE_URL + "/auth/v1/user", {
    method: "PUT",
    cache: "no-store",
    redirect: "error",
    headers: {
      apikey: process.env.SUPABASE_PUBLISHABLE_KEY,
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ password }),
  });
  if (response.ok) {
    (await cookies()).delete(sessionName);
  }
  return response.ok;
}

// Use a configured origin, never a request-supplied host. If unset, Supabase
// redirects to its Site URL and Activation handles the recovery fragment.
export async function requestReset(email) {
  const db = client();
  if (
    !db ||
    typeof email !== "string" ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  )
    return false;
  const site = process.env.SITE_URL;
  const { error } = await db.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: site ? new URL("/reset-password", site).href : undefined,
  });
  // Do not distinguish registered from unregistered email addresses.
  return !error || error.code === "user_not_found";
}

export async function register(form) {
  const email = form.get("email"),
    password = form.get("password");
  const db = client();
  if (
    !db ||
    typeof email !== "string" ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    typeof password !== "string" ||
    password.length < 14 ||
    Buffer.byteLength(password, "utf8") > 72 ||
    password !== form.get("repeat")
  )
    return false;
  const { error } = await db.auth.signUp({ email: email.trim(), password });
  return !error || error.code === "user_already_exists";
}
