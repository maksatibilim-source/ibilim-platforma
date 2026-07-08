"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { BarChart3, LayoutGrid, Settings, Users } from "lucide-react";
import { api } from "@/lib/client";
import type { SchoolDTO, SessionUser, UserDTO } from "@/lib/types";
import AppHeader from "./AppHeader";
import StaffManager from "./StaffManager";
import TeamDashboard from "./TeamDashboard";
import SchoolSettings from "./SchoolSettings";

// DnD SSR мәселесін болдырмау үшін динамикалық импорт
const Planner = dynamic(() => import("./Planner"), {
  ssr: false,
  loading: () => (
    <div className="py-16 text-center text-neutral-400">Жүктелуде...</div>
  ),
});

type Tab = "planner" | "team" | "staff" | "settings";

export default function DirectorApp({
  user,
  school,
  onSchoolChange,
  loaded,
}: {
  user: SessionUser;
  school: SchoolDTO | null;
  onSchoolChange: (s: SchoolDTO) => void;
  loaded: boolean;
}) {
  const [tab, setTab] = useState<Tab>("planner");
  const [staff, setStaff] = useState<UserDTO[]>([]);

  function loadStaff() {
    api.get<UserDTO[]>("/api/users").then(setStaff).catch(() => {});
  }
  useEffect(() => {
    loadStaff();
  }, []);

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "planner", label: "Жоспар", icon: <LayoutGrid size={16} /> },
    { id: "team", label: "Команда", icon: <BarChart3 size={16} /> },
    { id: "staff", label: "Қызметкерлер", icon: <Users size={16} /> },
    { id: "settings", label: "Баптаулар", icon: <Settings size={16} /> },
  ];

  return (
    <div className="min-h-screen">
      <AppHeader
        user={user}
        logo={school?.logo}
        schoolName={school?.name}
        right={
          <div className="hidden items-center gap-1 rounded-xl bg-black/5 p-1 md:flex dark:bg-white/5">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`tab ${tab === t.id ? "tab-active" : ""}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      />

      {/* Мобиль табтар */}
      <div className="flex gap-1 overflow-x-auto border-b border-black/5 px-2 py-2 md:hidden dark:border-white/5">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`tab flex shrink-0 items-center gap-1.5 ${
              tab === t.id ? "tab-active" : ""
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {tab === "planner" && <Planner user={user} staff={staff} />}
      {tab === "team" && <TeamDashboard />}
      {tab === "staff" && (
        <StaffManager staff={staff} onChange={loadStaff} />
      )}
      {tab === "settings" && school && (
        <SchoolSettings
          school={school}
          isAdmin={false}
          onSaved={onSchoolChange}
        />
      )}
      {!loaded && (
        <div className="py-16 text-center text-neutral-400">Жүктелуде...</div>
      )}
    </div>
  );
}
