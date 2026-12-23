import { redirect } from "next/navigation";
import { myProfile } from "../socialData";
import { accountSession, collection, ownerClient } from "../database";
import Collection from "../Collection";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Biblioteca · allinone",
  robots: { index: false, follow: false },
};

export default async function Library() {
  const session = await accountSession();
  if (!session) redirect("/login");
  const [links, owner, profile] = await Promise.all([
    collection(session.db),
    ownerClient(),
    myProfile(session),
  ]);
  return (
    <Collection
      library
      signedIn
      profile={profile}
      admin={!!owner}
      links={links}
    />
  );
}
