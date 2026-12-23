import { notFound } from "next/navigation";
import { viewer, feed, profileFields } from "../../socialData";
import Collection from "../../Collection";
export default async function Profile({ params }) {
  const { handle } = await params;
  if (!/^[a-z0-9][a-z0-9_]{2,23}$/i.test(handle)) notFound();
  const { db, me, followed, signedIn } = await viewer();
  const { data: person, error } = await db
    .from("allinone_profiles")
    .select(profileFields)
    .eq("handle", handle.toLowerCase())
    .maybeSingle();
  if (error) throw Error("Profile unavailable");
  if (!person) notFound();
  return (
    <Collection
      signedIn={signedIn}
      links={await feed(db, person.user_id)}
      social={{ person, me, subscribed: followed.includes(person.user_id) }}
    />
  );
}
