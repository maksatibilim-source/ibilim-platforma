"use client";
import { useEffect, useState } from "react";
import { ArrowLeft, Building2, Plus, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/client";
import type { SchoolDTO } from "@/lib/types";
import Logo from "./Logo";
import Modal from "./Modal";
import SchoolSettings from "./SchoolSettings";
import ImportPanel from "./ImportPanel";
import AdminUsers from "./AdminUsers";

export default function AdminDashboard() {
  const [schools, setSchools] = useState<SchoolDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<SchoolDTO | null>(null);
  const [tab, setTab] = useState<"settings" | "import" | "users">("settings");

  function load() {
    setLoading(true);
    api
      .get<SchoolDTO[]>("/api/schools")
      .then(setSchools)
      .catch(() => {})
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function removeSchool(s: SchoolDTO) {
    if (!confirm(`«${s.name}» мектебін және барлық деректерін өшіру керек пе?`))
      return;
    await api.delete(`/api/schools/${s.id}`).catch(() => {});
    setSelected(null);
    load();
  }

  // ── Мектеп детальі ──
  if (selected) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-5">
        <button
          onClick={() => setSelected(null)}
          className="mb-4 inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-brand-700"
        >
          <ArrowLeft size={16} /> Мектептерге оралу
        </button>

        <div className="mb-4 flex items-center gap-3">
          <Logo logo={selected.logo} size={48} />
          <div className="flex-1">
            <h1 className="text-xl font-bold">{selected.name}</h1>
            <p className="text-sm text-neutral-500">
              Директор: {selected.directorName || "—"}
            </p>
          </div>
          <button onClick={() => removeSchool(selected)} className="btn-danger">
            <Trash2 size={16} />
          </button>
        </div>

        <div className="mb-4 flex gap-1 rounded-xl bg-black/5 p-1 dark:bg-white/5">
          <button
            onClick={() => setTab("settings")}
            className={`tab flex-1 ${tab === "settings" ? "tab-active" : ""}`}
          >
            Баптаулар
          </button>
          <button
            onClick={() => setTab("import")}
            className={`tab flex-1 ${tab === "import" ? "tab-active" : ""}`}
          >
            Импорт
          </button>
          <button
            onClick={() => setTab("users")}
            className={`tab flex-1 ${tab === "users" ? "tab-active" : ""}`}
          >
            Тіркелгілер
          </button>
        </div>

        {tab === "settings" && (
          <SchoolSettings
            school={selected}
            isAdmin
            onSaved={(s) => {
              setSelected(s);
              setSchools((prev) => prev.map((x) => (x.id === s.id ? s : x)));
            }}
          />
        )}
        {tab === "import" && (
          <ImportPanel
            schoolId={selected.id}
            hasSheet={!!selected.sheetUrl && !!selected.sheetYearStart}
            yearStart={selected.sheetYearStart}
          />
        )}
        {tab === "users" && <AdminUsers schoolId={selected.id} />}
      </div>
    );
  }

  // ── Мектептер тізімі ──
  return (
    <div className="mx-auto max-w-5xl px-4 py-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Мектептер</h1>
          <p className="text-sm text-neutral-500">
            Мектеп ашып, директор тағайындаңыз
          </p>
        </div>
        <button onClick={() => setCreating(true)} className="btn-primary">
          <Plus size={18} />
          <span className="hidden sm:inline">Мектеп қосу</span>
        </button>
      </div>

      {loading ? (
        <div className="py-16 text-center text-neutral-400">Жүктелуде...</div>
      ) : schools.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 p-10 text-center">
          <Building2 size={32} className="text-neutral-300" />
          <p className="text-neutral-500">Әзірше мектеп жоқ</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {schools.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setSelected(s);
                setTab("settings");
              }}
              className="card card-hover flex items-center gap-3 p-4 text-left"
            >
              <Logo logo={s.logo} size={44} />
              <div className="min-w-0">
                <div className="truncate font-semibold">{s.name}</div>
                <div className="truncate text-xs text-neutral-500">
                  {s.directorName || "Директор жоқ"} · {s.userCount ?? 0} адам
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {creating && (
        <CreateSchool
          onClose={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            load();
          }}
        />
      )}
    </div>
  );
}

function CreateSchool({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState("");
  const [directorName, setDirectorName] = useState("");
  const [directorUsername, setDirectorUsername] = useState("");
  const [directorPassword, setDirectorPassword] = useState("");
  const [directorPosition, setDirectorPosition] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.post("/api/schools", {
        name,
        directorName,
        directorUsername,
        directorPassword,
        directorPosition,
      });
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Қате");
      setSaving(false);
    }
  }

  return (
    <Modal title="Жаңа мектеп" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="label">Мектеп атауы</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input"
            required
          />
        </div>
        <div className="border-t border-black/5 pt-3 text-sm font-semibold dark:border-white/5">
          Директор
        </div>
        <div>
          <label className="label">Аты-жөні</label>
          <input
            value={directorName}
            onChange={(e) => setDirectorName(e.target.value)}
            className="input"
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Логин</label>
            <input
              value={directorUsername}
              onChange={(e) => setDirectorUsername(e.target.value)}
              className="input"
              required
            />
          </div>
          <div>
            <label className="label">Пароль</label>
            <input
              type="password"
              value={directorPassword}
              onChange={(e) => setDirectorPassword(e.target.value)}
              className="input"
              placeholder="кемінде 8 таңба"
              required
            />
          </div>
        </div>
        <div>
          <label className="label">Қызметі (қаласаңыз)</label>
          <input
            value={directorPosition}
            onChange={(e) => setDirectorPosition(e.target.value)}
            className="input"
            placeholder="Директор"
          />
        </div>

        {error && <div className="text-sm text-danger">{error}</div>}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-outline">
            Бас тарту
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Сақталуда..." : "Құру"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
