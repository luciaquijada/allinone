import { initial } from "./resources";
import Activation from "./Activation";
import Collection from "./Collection";
import { collection, ownerClient } from "./database";
export const dynamic = "force-dynamic";
export default async function Page() {
  if (process.env.NODE_ENV === "development" && !process.env.SUPABASE_URL)
    return <Collection links={initial} admin={false} />;
  const [links, owner] = await Promise.all([collection(), ownerClient()]);
  return (
    <>
      <Activation />
      <Collection links={links} admin={!!owner} />
    </>
  );
}
