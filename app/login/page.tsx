import { Suspense } from "react";
import LoginForm from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center px-6 bg-gradient-to-b from-cream to-sky">
          <p className="text-sm text-slate-500">Yuklanmoqda...</p>
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
