"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Supabase ba'zan xatolarni URL hash (#error=...) da qaytaradi.
 * Hash server/middleware ga ko'rinmaydi — clientda ushlaymiz.
 */
export default function AuthHashHandler() {
  const router = useRouter();

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) return;

    const params = new URLSearchParams(hash);
    const errorCode = params.get("error_code") || params.get("error");
    if (!errorCode) return;

    const target =
      errorCode === "otp_expired"
        ? "/login?error=otp_expired"
        : "/login?error=auth";
    router.replace(target);
  }, [router]);

  return null;
}
