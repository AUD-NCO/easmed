import { redirect } from "next/navigation";

// The bare address opens the current design, so its URL always says which version it is.
export default function RootPage() {
  redirect("/v2");
}
