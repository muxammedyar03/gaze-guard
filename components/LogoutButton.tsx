"use client";

import { logout } from "@/app/auth/actions";
import { clearOfflineDb } from "@/lib/offline";

export default function LogoutButton({
  className = "",
  children = "Chiqish",
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  async function handleLogout() {
    try {
      await clearOfflineDb();
    } catch {
      // Ignore IndexedDB errors on logout
    }
    await logout();
  }

  return (
    <button type="button" onClick={handleLogout} className={className}>
      {children}
    </button>
  );
}
