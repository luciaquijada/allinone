import "server-only";
import { accountSession, client } from "./database";
import { privateUrl } from "../extension/links.mjs";
import { redirect } from "next/navigation";

export const profileFields = "user_id,handle,display_name,bio";
export async function myProfile(session) {
  if (!session) return null;
  const { data } = await session.db
    .from("allinone_profiles")
    .select(profileFields)
    .eq("user_id", session.id)
    .maybeSingle();
  return data;
}

export async function viewer(required = false) {
  const session = await accountSession();
  if (required && !session) redirect("/login");
  const db = session?.db || client();
  const me = await myProfile(session);
  const followed = [];
  if (me) {
    for (let i = 0; ; i += 500) {
      const { data, error } = await db
        .from("allinone_follows")
        .select("followed")
        .eq("follower", session.id)
        .order("followed")
        .range(i, i + 499);
      if (error) throw Error("Subscriptions unavailable");
      followed.push(...data.map((row) => row.followed));
      if (data.length < 500) break;
    }
  }
  return { db, me, followed, signedIn: !!session };
}

export async function feed(db, author, following = false) {
  const result = [];
  for (let i = 0; ; i += 500) {
    // A nested inner join uses the viewer's own follow rows under RLS.
    const relation = following
      ? ",allinone_follows!allinone_follows_followed_fkey!inner(followed)"
      : "";
    let query = db
      .from("allinone_posts")
      .select(
        "id,url,title,description,description_en,category,author,allinone_profiles!inner(handle" +
          relation +
          ")",
      );
    if (author) query = query.eq("author", author);
    const { data, error } = await query
      .order("published_at", { ascending: false })
      .order("id")
      .range(i, i + 499);
    if (error) return null;
    for (const { allinone_profiles, ...item } of data) {
      if (privateUrl(item.url))
        result.push({ ...item, handle: allinone_profiles.handle });
    }
    if (data.length < 500) return result;
  }
}
