import { viewer, feed } from "../socialData";
import Collection from "../Collection";
export const metadata = {
  title: "Siguiendo · allinone",
  robots: { index: false },
};
export default async function Following() {
  const { db, me, followed } = await viewer(true);
  return (
    <Collection
      signedIn
      links={followed.length ? await feed(db, null, true) : []}
      social={{ following: true, me }}
    />
  );
}
