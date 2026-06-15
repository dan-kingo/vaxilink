import { redirect } from "next/navigation";

export default function RootPage() {
  // The dashboard layout guards auth and bounces guests to /login.
  redirect("/dashboard");
}
