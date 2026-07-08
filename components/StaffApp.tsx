"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { Bell, LayoutGrid } from "lucide-react";
import type { SchoolDTO, SessionUser } from "@/lib/types";
import AppHeader from "./AppHeader";
import TelegramLink from "./TelegramLink";

const Planner = dynamic(() => import("./Planner"), {
  ssr: false,
  loading: () => (
    <div className="py-16 text-center text-neutral-400">Жүктелуде...</div>
  ),
});

export default function StaffApp({
  user,
  school,
  loaded,
}: {
  user: SessionUser;
  school: SchoolDTO | null;
  loaded: boolean;
}) {
  const [tab, setTab] = useState<"planner" | "profile">("planner");

  return (
    <div className="min-h-screen">
      <AppHeader
        user={user}
        logo={school?.logo}
        schoolName={school?.name}
        right={
          <div className="flex items-center gap-1 rounded-xl bg-black/5 p-1 dark:bg-white/5">
            <button
              onClick={() => setTab("planner")}
              className={`tab flex items-center gap-1.5 ${
                tab === "planner" ? "tab-active" : ""
              }`}
            >
              <LayoutGrid size={16} />
              <span className="hidden sm:inline">Жоспар</span>
            </button>
            <button
              onClick={() => setTab("profile")}
              className={`tab flex items-center gap-1.5 ${
                tab === "profile" ? "tab-active" : ""
              }`}
            >
              <Bell size={16} />
              <span className="hidden sm:inline">Хабарландыру</span>
            </button>
          </div>
        }
      />

      {tab === "planner" && <Planner user={user} staff={[]} />}
      {tab === "profile" && (
        <div className="mx-auto max-w-lg px-4 py-6">
          <TelegramLink hasLink={!!user.tgChatId} />
        </div>
      )}
      {!loaded && tab === "planner" && (
        <div className="py-16 text-center text-neutral-400">Жүктелуде...</div>
      )}
    </div>
  );
}
