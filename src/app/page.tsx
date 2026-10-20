import { redirect } from "next/navigation";

// Root route — redirect to (main) group landing page
export default function RootPage() {
  redirect("/");
}
