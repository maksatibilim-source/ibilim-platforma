"use client";
import { LogOut } from "lucide-react";
import { api } from "@/lib/client";
import { APP_NAME, ROLE_LABELS } from "@/lib/constants";
import type { SessionUser } from "@/lib/types";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

export default function AppHeader({
  user,
  logo,
  schoolName,
  right,
}: {
  user: SessionUser;
  logo?: string | null;
  schoolName?: string | null;
  right?: React.ReactNode;
}) {
  async function logout() {
    await api.post("/api/auth/logout").catch(() => {});
    window.location.reload();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-black/5 bg-white/80 backdrop-blur dark:border-white/5 dark:bg-[#101914]/80">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <Logo logo={logo} size={40} />
        <div className="min-w-0">
          <div className="truncate text-base font-bold leading-tight text-brand-800 dark:text-brand-100">
            {schoolName || APP_NAME}
          </div>
          <div className="truncate text-xs text-neutral-500 dark:text-neutral-400">
            {user.name} · {ROLE_LABELS[user.role]}
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {right}
          <ThemeToggle />
          <button
            onClick={logout}
            aria-label="Шығу"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 text-neutral-600 transition-colors hover:bg-black/5 dark:border-white/10 dark:text-neutral-300 dark:hover:bg-white/5"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
