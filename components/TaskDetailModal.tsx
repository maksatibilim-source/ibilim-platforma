"use client";
import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { api, ApiError } from "@/lib/client";
import type { CommentDTO, TaskDTO, UserDTO } from "@/lib/types";
import { STATUS_LABELS } from "@/lib/constants";
import Modal from "./Modal";

export default function TaskDetailModal({
  task,
  isDirector,
  staff,
  onClose,
  onUpdated,
  onDeleted,
}: {
  task: TaskDTO;
  isDirector: boolean;
  staff: UserDTO[];
  onClose: () => void;
  onUpdated: (t: TaskDTO) => void;
  onDeleted: (id: string) => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [type, setType] = useState(task.type);
  const [status, setStatus] = useState(task.status);
  const [deadline, setDeadline] = useState(task.deadline || "");
  const [assignedToId, setAssignedToId] = useState(task.assignedToId || "");
  const [recurrence, setRecurrence] = useState(task.recurrence);

  const [comments, setComments] = useState<CommentDTO[]>([]);
  const [newComment, setNewComment] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get<CommentDTO[]>(`/api/tasks/${task.id}/comments`)
      .then(setComments)
      .catch(() => {});
  }, [task.id]);

  async function save() {
    setError("");
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { status };
      if (isDirector) {
        payload.title = title;
        payload.type = type;
        payload.deadline = deadline || null;
        payload.assignedToId = assignedToId || null;
        payload.recurrence = recurrence;
      }
      const updated = await api.patch<TaskDTO>(`/api/tasks/${task.id}`, payload);
      onUpdated(updated);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Қате");
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm("Тапсырманы өшіру керек пе?")) return;
    try {
      await api.delete(`/api/tasks/${task.id}`);
      onDeleted(task.id);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Қате");
    }
  }

  async function addComment(e: React.FormEvent) {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const c = await api.post<CommentDTO>(`/api/tasks/${task.id}/comments`, {
        text: newComment,
      });
      setComments((prev) => [...prev, c]);
      setNewComment("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Қате");
    }
  }

  return (
    <Modal title="Тапсырма" onClose={onClose} wide>
      <div className="space-y-4">
        {isDirector ? (
          <div>
            <label className="label">Атауы</label>
            <textarea
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input min-h-[60px] resize-y"
            />
          </div>
        ) : (
          <div className="text-base font-semibold">{task.title}</div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="label">Статус</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as typeof status)}
              className="input"
            >
              {(["pending", "in_progress", "done"] as const).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>

          {isDirector && (
            <>
              <div>
                <label className="label">Түрі</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as typeof type)}
                  className="input"
                >
                  <option value="minor">Қосымша</option>
                  <option value="major">Маңызды</option>
                </select>
              </div>
              <div>
                <label className="label">Мерзімі</label>
                <input
                  type="time"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="input"
                />
              </div>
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
              <label className="flex items-center gap-2 pt-6 text-sm sm:col-span-2">
                <input
                  type="checkbox"
                  checked={recurrence === "weekly"}
                  onChange={(e) =>
                    setRecurrence(e.target.checked ? "weekly" : "none")
                  }
                  className="h-4 w-4 accent-brand-700"
                />
                Апта сайын қайталанады
              </label>
            </>
          )}
        </div>

        {error && <div className="text-sm text-danger">{error}</div>}

        <div className="flex items-center justify-between gap-2">
          {isDirector ? (
            <button onClick={remove} className="btn-danger">
              Өшіру
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-outline">
              Жабу
            </button>
            <button onClick={save} disabled={saving} className="btn-primary">
              {saving ? "Сақталуда..." : "Сақтау"}
            </button>
          </div>
        </div>

        {/* Пікірлер */}
        <div className="border-t border-black/5 pt-4 dark:border-white/5">
          <div className="mb-2 text-sm font-semibold">Пікірлер</div>
          <div className="space-y-2">
            {comments.length === 0 && (
              <div className="text-sm text-neutral-400">Әзірше пікір жоқ</div>
            )}
            {comments.map((c) => (
              <div
                key={c.id}
                className="rounded-xl bg-black/[0.03] px-3 py-2 text-sm dark:bg-white/5"
              >
                <div className="mb-0.5 text-xs font-medium text-brand-700 dark:text-brand-100">
                  {c.authorName}
                </div>
                <div className="whitespace-pre-wrap">{c.text}</div>
              </div>
            ))}
          </div>

          <form onSubmit={addComment} className="mt-3 flex gap-2">
            <input
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="input"
              placeholder="Пікір жазу..."
            />
            <button type="submit" className="btn-primary px-3">
              <Send size={16} />
            </button>
          </form>
        </div>
      </div>
    </Modal>
  );
}
