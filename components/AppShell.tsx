"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import type { SchoolDTO, SessionUser } from "@/lib/types";
import AppHeader from "./AppHeader";
import PWARegister from "./PWARegister";
import AdminDashboard from "./AdminDashboard";
import DirectorApp from "./DirectorApp";
import StaffApp from "./StaffApp";

export default function AppShell({ user }: { user: SessionUser }) {
  const [school, setSchool] = useState<SchoolDTO | null>(null);
  const [loaded, setLoaded] = useState(user.role === "admin");

  useEffect(() => {
    if (user.role === "admin") return;
    api
      .get<SchoolDTO[]>("/api/schools")
      .then((list) => setSchool(list[0] ?? null))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [user.role]);

  if (user.role === "admin") {
    return (
      <div className="app-bg min-h-screen">
        <PWARegister />
        <AppHeader user={user} />
        <AdminDashboard />
      </div>
    );
  }

  return (
    <div className="app-bg min-h-screen">
      <PWARegister />
      {user.role === "director" ? (
        <DirectorApp
          user={user}
          school={school}
          onSchoolChange={setSchool}
          loaded={loaded}
        />
      ) : (
        <StaffApp user={user} school={school} loaded={loaded} />
      )}
    </div>
  );
}
