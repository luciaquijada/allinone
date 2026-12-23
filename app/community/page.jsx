import { viewer, profileFields } from "../socialData";
import { Directory } from "../Social";
export const metadata = { title: "Comunidad · allinone" };
export default async function Community({ searchParams }) {
  const { db, me, signedIn, followed } = await viewer();
  const params = await searchParams;
  const q = String(params.q || "")
    .trim()
    .replace(/^@/, "")
    .replace(/[^\p{L}\p{N}_ -]/gu, "")
    .slice(0, 48);
  const page = Math.max(1, Math.min(10000, parseInt(params.page, 10) || 1));
  let query = db
    .from("allinone_profiles")
    .select(profileFields)
    .order("handle");
  if (q)
    query = query.or("handle.ilike.*" + q + "*,display_name.ilike.*" + q + "*");
  const { data, error } = await query.range((page - 1) * 24, page * 24);
  if (error) throw Error("Directory unavailable");
  return (
    <Directory
      {...{ me, signedIn, q, page }}
      people={data
        .slice(0, 24)
        .map((p) => ({ ...p, subscribed: followed.includes(p.user_id) }))}
      more={data.length > 24}
    />
  );
}
