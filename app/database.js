import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export const sessionName =
  process.env.NODE_ENV === "production"
    ? "__Host-allinone-session"
    : "allinone-session";
export function client(token) {
  const url = process.env.SUPABASE_URL,
    key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: {
      flowType: "implicit",
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    ...(token ? { accessToken: async () => token } : {}),
    global: {
      fetch: (input, opts) => fetch(input, { ...opts, cache: "no-store" }),
    },
  });
}

export async function ownerClient(token) {
  token ??= (await cookies()).get(sessionName)?.value;
  if (!token) return null;
  const db = client(token);
  if (!db) return null;
  const { data, error } = await db
    .from("allinone_owner")
    .select("user_id")
    .maybeSingle();
  return !error && data ? db : null;
}

export async function collection() {
  const db = client();
  if (!db) return null;
  const rows = [];
  for (let offset = 0; ;) {
    const { data, error } = await db
      .from("allinone_links")
      .select("id,url,title,description,description_en,category")
      .order("created_at", { ascending: false })
      .order("id")
      .range(offset, offset + 499);
    if (error) return null;
    rows.push(...data);
    if (data.length < 500) return rows;
    offset += data.length;
  }
}
