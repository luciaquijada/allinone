import { initial } from "./resources";
import Activation from "./Activation";
import Collection from "./Collection";
import { accountClient, collection, ownerClient } from "./database";
export const dynamic = "force-dynamic";
export default async function Page() {
  if (process.env.NODE_ENV === "development" && !process.env.SUPABASE_URL)
    return <Collection links={initial} admin={false} />;
  const [links, owner, account] = await Promise.all([
    collection(),
    ownerClient(),
    accountClient(),
  ]);
  return (
    <>
      <Activation />
      <Collection links={links} admin={!!owner} signedIn={!!account} />
    </>
  );
}
