import Login from "@/components/Login";
import V1Palette from "@/components/v1/Palette";

export const metadata = { title: "Atenvia V1" };

export default function V1LoginPage() {
  return (
    <V1Palette>
      <Login home="/v1/dashboard" simple />
    </V1Palette>
  );
}
