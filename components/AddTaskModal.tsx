"use client";
import { useState } from "react";
import { api, ApiError } from "@/lib/client";
import type { TaskDTO, UserDTO } from "@/lib/types";
import { COLUMN_LABELS, COLUMN_ORDER } from "@/lib/constants";
import Modal from "./Modal";

export default function AddTaskModal({
  weekKey,
  isDirector,
  staff,
  defaultColumn,
  onClose,
  onCreated,
}: {
  weekKey: string;
  isDirector: boolean;
  staff: UserDTO[];
  defaultColumn?: string;
  onClose: () => void;
  onCreated: (t: TaskDTO) => void;
}) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<"minor" | "major">("minor");
  const [columnId, setColumnId] = useState(defaultColumn || "unassigned");
  const [deadline, setDeadline] = useState("");
  const [recurrence, setRecurrence] = useState<"none" | "weekly">("none");
  const [assignedToId, setAssignedToId] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const created = await api.post<TaskDTO>("/api/tasks", {
        title,
        type,
        weekKey,
        columnId,
        deadline: deadline || null,
        recurrence,
        assignedToId: isDirector ? assignedToId || null : undefined,
      });
      onCreated(created);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Қате");
      setSaving(false);
    }
  }

  return (
    <Modal title="Жаңа тапсырма" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">Тапсырма атауы</label>
          <textarea
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input min-h-[70px] resize-y"
            placeholder="Не істеу керек?"
            required
            autoFocus
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Түрі</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as "minor" | "major")}
              className="input"
            >
              <option value="minor">Қосымша</option>
              <option value="major">Маңызды</option>
            </select>
          </div>
          <div>
            <label className="label">Баған</label>
            <select
              value={columnId}
              onChange={(e) => setColumnId(e.target.value)}
              className="input"
            >
              {COLUMN_ORDER.filter((c) => c !== "next_week").map((c) => (
                <option key={c} value={c}>
                  {COLUMN_LABELS[c]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Мерзімі (сағат)</label>
            <input
              type="time"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="input"
            />
          </div>
          {isDirector && (
            <div>
              <label className="label">Орындаушы</label>
              <select
                value={assignedToId}
                onChange={(e) => setAssignedToId(e.target.value)}
                className="input"
              >
                <option value="">— Тағайындалмаған —</option>
                {staff.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={recurrence === "weekly"}
            onChange={(e) => setRecurrence(e.target.checked ? "weekly" : "none")}
            className="h-4 w-4 accent-brand-700"
          />
          Апта сайын қайталанады
        </label>

        {error && <div className="text-sm text-danger">{error}</div>}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-outline">
            Бас тарту
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Сақталуда..." : "Қосу"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
