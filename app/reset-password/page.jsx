import Access from "../Access";

export const metadata = {
  title: "Restablecer contraseña · allinone",
  robots: { index: false },
};

export default function ResetPassword() {
  return <Access recovery />;
}
