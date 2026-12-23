import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export const sessionName = "allinone-session";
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

export async function collection(privateDB) {
  const db = privateDB || client();
  if (!db) return null;
  const rows = [];
  for (let offset = 0; ;) {
    const { data, error } = await db
      .from(privateDB ? "allinone_saves" : "allinone_links")
      .select(
        "id,url,title,description,description_en,category" +
          (privateDB
            ? ",note,folder,tags,favorite,pending,created_at,is_public"
            : ""),
      )
      .order("created_at", { ascending: false })
      .order("id")
      .range(offset, offset + 499);
    if (error) return null;
    rows.push(...data);
    if (data.length < 500) return rows;
    offset += data.length;
  }
}

// Validate the session with Auth. Table access still uses this user's JWT and RLS.
export async function accountClient(token) {
  return (await accountSession(token))?.db ?? null;
}
export async function accountSession(token) {
  token ??= (await cookies()).get(sessionName)?.value;
  if (!token) return null;
  const auth = client();
  if (!auth) return null;
  const { data, error } = await auth.auth.getUser(token);
  return !error && data.user?.email_confirmed_at && !data.user.is_anonymous
    ? { db: client(token), id: data.user.id }
    : null;
}
