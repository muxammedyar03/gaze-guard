"use client";

import { logout } from "@/app/auth/actions";

export default function LogoutButton({
  className = "",
  children = "Chiqish",
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <form action={logout}>
      <button type="submit" className={className}>
        {children}
      </button>
    </form>
  );
}
