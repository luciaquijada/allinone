import { viewer } from "../socialData";
import { ProfileEditor } from "../Social";
export const metadata = {
  title: "Perfil · allinone",
  robots: { index: false },
};
export default async function Profile() {
  const { me } = await viewer(true);
  return <ProfileEditor profile={me} />;
}
