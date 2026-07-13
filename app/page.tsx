import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AuthHashHandler from "@/components/AuthHashHandler";

export default async function HomePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 text-center island-gradient">
      <AuthHashHandler />
      <h1 className="text-3xl font-bold text-slate-800 mb-3">
        Ko&apos;zni tiyish
      </h1>
      <p className="text-slate-600 text-sm max-w-sm mb-10 leading-relaxed">
        Telefonda, real hayotda va televizorda — har kuni uchala sohada ham
        nazarni tiy. 40 kunlik sinovni boshlang.
      </p>
      <div className="flex flex-col gap-3 w-full max-w-xs">
        <Link
          href="/register"
          className="px-6 py-3 rounded-full bg-emerald-500 text-white text-sm font-medium hover:bg-emerald-600 transition-colors shadow-sm"
        >
          Ro&apos;yxatdan o&apos;tish
        </Link>
        <Link
          href="/login"
          className="px-6 py-3 rounded-full border-2 border-slate-300 text-sm text-slate-700 hover:border-slate-400 transition-colors bg-white/60"
        >
          Kirish
        </Link>
      </div>
    </main>
  );
}
