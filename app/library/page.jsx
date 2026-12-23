import { redirect } from "next/navigation";
import { accountClient, collection, ownerClient } from "../database";
import Collection from "../Collection";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Biblioteca · allinone",
  robots: { index: false, follow: false },
};

export default async function Library() {
  const db = await accountClient();
  if (!db) redirect("/login");
  const [links, owner] = await Promise.all([collection(db), ownerClient()]);
  return <Collection library signedIn admin={!!owner} links={links} />;
}
