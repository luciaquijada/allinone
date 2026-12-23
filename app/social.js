"use server";
import { accountSession } from "./database";
import { revalidatePath } from "next/cache";

export async function editProfile(form) {
  const session = await accountSession();
  if (!session) return "Vuelve a iniciar sesión.";
  const { db, id } = session;
  const handle = String(form.get("handle") || "")
    .trim()
    .toLowerCase();
  const display_name = String(form.get("display_name") || "").trim();
  const bio = String(form.get("bio") || "").trim();
  if (
    !/^[a-z0-9][a-z0-9_]{2,23}$/.test(handle) ||
    !display_name ||
    display_name.length > 48 ||
    bio.length > 180
  )
    return "Revisa los datos del perfil.";
  const table = db.from("allinone_profiles");
  const { data: existing, error: lookup } = await table
    .select("handle")
    .eq("user_id", id)
    .maybeSingle();
  if (lookup) return "No se pudo cargar el perfil.";
  const row = { handle, display_name, bio };
  const query = existing
    ? table.update(row).eq("user_id", id)
    : table.insert(row);
  const { error } = await query.select("handle").single();
  if (error)
    return ["23505", "42501"].includes(error.code)
      ? "Ese alias no está disponible."
      : "No se pudo guardar el perfil.";
  revalidatePath("/profile");
  return null;
}

export async function followUser(target, follow) {
  const session = await accountSession();
  if (
    !session ||
    typeof target !== "string" ||
    !/^[a-f0-9-]{36}$/i.test(target) ||
    session.id === target ||
    typeof follow !== "boolean"
  )
    return false;
  const table = session.db.from("allinone_follows");
  const { error } = await (follow
    ? table.insert({ followed: target })
    : table.delete().eq("followed", target).eq("follower", session.id));
  if (error && error.code !== "23505") return false;
  revalidatePath("/following");
  return true;
}
