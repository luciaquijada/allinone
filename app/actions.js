"use server";
import { cookies, headers } from "next/headers";
import { allowAttempt } from "./authLimits.mjs";
import { revalidatePath } from "next/cache";
import { client, ownerClient, sessionName } from "./database";
import { categories } from "./resources";

const cookieOptions = {
  path: "/",
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
};

async function permitted(action) {
  const h = await headers();
  const site = h.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  return allowAttempt(
    action,
    process.env.VERCEL === "1"
      ? h.get("x-vercel-forwarded-for")?.split(",")[0].trim()
      : null,
  );
}

export async function login(form) {
  if (!(form instanceof FormData) || !(await permitted("login"))) return false;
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
  if (!(await ownerClient(data.session.access_token))) {
    await db.auth.signOut({ scope: "local" });
    return false;
  }
  const jar = await cookies();
  jar.set(sessionName, data.session.access_token, {
    ...cookieOptions,
    maxAge: Math.min(data.session.expires_in, 3600),
  });
  return true;
}
export async function logout() {
  const jar = await cookies();
  const token = jar.get(sessionName)?.value;
  jar.set(sessionName, "", { ...cookieOptions, maxAge: 0 });
  if (token) await client()?.auth.admin.signOut(token, "local");
}
export async function mutate(mode, id, fields) {
  const db = await ownerClient();
  if (!db) return "Acceso denegado. Vuelve a iniciar sesión.";
  if (
    !["insert", "update", "delete"].includes(mode) ||
    (mode !== "insert" &&
      (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)))
  )
    return "Operación no válida.";
  const table = db.from("allinone_links");
  let request;
  if (mode === "delete") request = table.delete().eq("id", id);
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
    request =
      mode === "insert" ? table.insert(row) : table.update(row).eq("id", id);
  }
  const { error } = await request.select("id").single();
  if (error)
    return error.code === "23505"
      ? "Este enlace ya está en la colección."
      : "No se pudo guardar el cambio. Recarga e inténtalo de nuevo.";
  revalidatePath("/");
  return null;
}

// Supabase returns a short-lived access token after email verification.
// Authorize the confirmed owner before accepting any password change.
export async function setOwnerPassword(token, password) {
  if (
    typeof token !== "string" ||
    !/^[A-Za-z0-9._-]+$/.test(token) ||
    token.length > 8192 ||
    typeof password !== "string" ||
    password.length > 72 ||
    Array.from(password.trim()).length < 14 ||
    Buffer.byteLength(password, "utf8") > 72
  )
    return false;
  if (!(await permitted("change"))) return false;
  const db = await ownerClient(token);
  if (!db) return false;
  const { data: recent, error } = await db.rpc(
    "allinone_recent_email_verification",
  );
  if (error || recent !== true) return false;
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
    (await cookies()).set(sessionName, "", { ...cookieOptions, maxAge: 0 });
    await client().auth.admin.signOut(token, "global");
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
  if (!(await permitted("reset"))) return true;
  const site = process.env.SITE_URL;
  const { error } = await db.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: site ? new URL("/reset-password", site).href : undefined,
  });
  // Do not distinguish registered from unregistered email addresses.
  return !error || !error.status || error.status < 500;
}
