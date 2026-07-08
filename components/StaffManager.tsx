"use client";
import { useState } from "react";
import { KeyRound, Plus, Trash2, UserPlus } from "lucide-react";
import { api, ApiError } from "@/lib/client";
import type { Role, UserDTO } from "@/lib/types";
import { ROLE_LABELS } from "@/lib/constants";
import Modal from "./Modal";

const STAFF_ROLES: Role[] = ["vice_principal", "teacher", "staff"];

export default function StaffManager({
  staff,
  onChange,
}: {
  staff: UserDTO[];
  onChange: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<UserDTO | null>(null);

  const members = staff.filter((u) => u.role !== "director");

  async function remove(u: UserDTO) {
    if (!confirm(`${u.name} қызметкерін өшіру керек пе?`)) return;
    await api.delete(`/api/users/${u.id}`).catch(() => {});
    onChange();
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Қызметкерлер</h1>
          <p className="text-sm text-neutral-500">
            Команда мүшелерін қосыңыз және басқарыңыз
          </p>
        </div>
        <button onClick={() => setAdding(true)} className="btn-primary">
          <UserPlus size={18} />
          <span className="hidden sm:inline">Қосу</span>
        </button>
      </div>

      <div className="card divide-y divide-black/5 p-0 dark:divide-white/5">
        {members.length === 0 && (
          <div className="p-6 text-center text-sm text-neutral-400">
            Әзірше қызметкер жоқ
          </div>
        )}
        {members.map((u) => (
          <div key={u.id} className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 font-semibold text-brand-800 dark:bg-brand-900/40 dark:text-brand-100">
              {u.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{u.name}</div>
              <div className="truncate text-xs text-neutral-500">
                @{u.username} · {u.position || ROLE_LABELS[u.role]}
                {u.hasTgLink && " · Telegram ✓"}
              </div>
            </div>
            <span className="badge bg-neutral-100 text-neutral-500 dark:bg-white/10 dark:text-neutral-300">
              {ROLE_LABELS[u.role]}
            </span>
            <button
              onClick={() => setEditing(u)}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5"
              aria-label="Өңдеу"
            >
              <KeyRound size={16} />
            </button>
            <button
              onClick={() => remove(u)}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-danger hover:bg-danger/10"
              aria-label="Өшіру"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>

      {adding && (
        <StaffForm
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            onChange();
          }}
        />
      )}
      {editing && (
        <StaffForm
          user={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            onChange();
          }}
        />
      )}
    </div>
  );
}

function StaffForm({
  user,
  onClose,
  onSaved,
}: {
  user?: UserDTO;
  onClose: () => void;
  onSaved: () => void;
}) {
  const editMode = !!user;
  const [name, setName] = useState(user?.name || "");
  const [username, setUsername] = useState(user?.username || "");
  const [password, setPassword] = useState("");
  const [position, setPosition] = useState(user?.position || "");
  const [role, setRole] = useState<Role>(user?.role || "staff");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      if (editMode) {
        const payload: Record<string, unknown> = { name, username, position, role };
        if (password) payload.password = password;
        await api.patch(`/api/users/${user!.id}`, payload);
      } else {
        await api.post("/api/users", {
          name,
          username,
          password,
          position,
          role,
        });
      }
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Қате");
      setSaving(false);
    }
  }

  return (
    <Modal
      title={editMode ? "Қызметкерді өңдеу" : "Жаңа қызметкер"}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="label">Аты-жөні</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="input" required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Логин</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="input"
              required
            />
          </div>
          <div>
            <label className="label">Рөлі</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="input"
            >
              {STAFF_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="label">Қызметі</label>
          <input
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            className="input"
            placeholder="Мыс. Тарих пәні мұғалімі"
          />
        </div>
        <div>
          <label className="label">
            {editMode ? "Жаңа пароль (өзгертпесеңіз — бос)" : "Пароль"}
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input"
            placeholder="кемінде 8 таңба"
            required={!editMode}
          />
        </div>

        {error && <div className="text-sm text-danger">{error}</div>}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-outline">
            Бас тарту
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            <Plus size={16} />
            {saving ? "Сақталуда..." : editMode ? "Сақтау" : "Қосу"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
