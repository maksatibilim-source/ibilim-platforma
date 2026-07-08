"use client";
import { useEffect, useState } from "react";
import { KeyRound } from "lucide-react";
import { api, ApiError } from "@/lib/client";
import type { UserDTO } from "@/lib/types";
import { ROLE_LABELS } from "@/lib/constants";
import Modal from "./Modal";

// Admin — берілген мектептің қолданушыларының логин/паролін өзгертеді
export default function AdminUsers({ schoolId }: { schoolId: string }) {
  const [users, setUsers] = useState<UserDTO[]>([]);
  const [editing, setEditing] = useState<UserDTO | null>(null);

  function load() {
    api
      .get<UserDTO[]>(`/api/users?schoolId=${schoolId}`)
      .then(setUsers)
      .catch(() => {});
  }
  useEffect(load, [schoolId]);

  return (
    <div className="card p-6">
      <h3 className="mb-3 text-base font-bold">Қолданушы тіркелгілері</h3>
      <div className="divide-y divide-black/5 dark:divide-white/5">
        {users.map((u) => (
          <div key={u.id} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{u.name}</div>
              <div className="truncate text-xs text-neutral-500">
                @{u.username} · {ROLE_LABELS[u.role]}
              </div>
            </div>
            <button
              onClick={() => setEditing(u)}
              className="btn-outline px-3 py-2 text-xs"
            >
              <KeyRound size={14} /> Тіркелгі
            </button>
          </div>
        ))}
        {users.length === 0 && (
          <div className="py-4 text-center text-sm text-neutral-400">
            Қолданушы жоқ
          </div>
        )}
      </div>

      {editing && (
        <CredForm
          user={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function CredForm({
  user,
  onClose,
  onSaved,
}: {
  user: UserDTO;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [username, setUsername] = useState(user.username);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { username };
      if (password) payload.password = password;
      await api.patch(`/api/users/${user.id}`, payload);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Қате");
      setSaving(false);
    }
  }

  return (
    <Modal title={`${user.name} — тіркелгі`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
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
          <label className="label">Жаңа пароль (бос — өзгертпейді)</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input"
            placeholder="кемінде 8 таңба"
          />
        </div>
        {error && <div className="text-sm text-danger">{error}</div>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-outline">
            Бас тарту
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Сақталуда..." : "Сақтау"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
