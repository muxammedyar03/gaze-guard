import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ChallengeTracker from "@/components/ChallengeTracker";

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen max-w-md mx-auto shadow-sm">
      <ChallengeTracker />
    </main>
  );
}
