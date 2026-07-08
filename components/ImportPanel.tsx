"use client";
import { useRef, useState } from "react";
import { FileUp, Link2 } from "lucide-react";
import { api, ApiError, uploadFile } from "@/lib/client";

type Result = { added: number; skipped: number };

export default function ImportPanel({
  schoolId,
  hasSheet,
  yearStart,
}: {
  schoolId: string;
  hasSheet: boolean;
  yearStart: string | null;
}) {
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [fileYearStart, setFileYearStart] = useState(yearStart || "");
  const fileRef = useRef<HTMLInputElement>(null);

  function show(r: Result) {
    setMsg(`Қосылды: ${r.added}, өткізілді: ${r.skipped}`);
  }

  async function importSheet() {
    setError("");
    setMsg("");
    setLoading(true);
    try {
      const r = await api.post<Result>("/api/import", { schoolId });
      show(r);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Қате");
    } finally {
      setLoading(false);
    }
  }

  async function importFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setMsg("");
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("schoolId", schoolId);
      fd.append("file", file);
      if (fileYearStart) fd.append("yearStart", fileYearStart);
      const r = await uploadFile<Result>("/api/import", fd);
      show(r);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Қате");
    } finally {
      setLoading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="card space-y-4 p-6">
      <h3 className="text-base font-bold">Жылдық жоспарды импорттау</h3>

      <div>
        <div className="mb-2 text-sm font-medium">1. Google Sheets сілтемесінен</div>
        <button
          onClick={importSheet}
          disabled={loading || !hasSheet}
          className="btn-outline"
        >
          <Link2 size={16} /> Сілтемеден импорттау
        </button>
        {!hasSheet && (
          <p className="mt-1 text-xs text-neutral-400">
            Алдымен «Баптаулар» бөлімінде сілтеме мен жыл басын орнатыңыз.
          </p>
        )}
      </div>

      <div className="border-t border-black/5 pt-4 dark:border-white/5">
        <div className="mb-2 text-sm font-medium">2. Файлдан (.xlsx / .csv)</div>
        <div className="mb-2">
          <label className="label">Оқу жылының басы</label>
          <input
            type="date"
            value={fileYearStart}
            onChange={(e) => setFileYearStart(e.target.value)}
            className="input max-w-xs"
          />
        </div>
        <button
          onClick={() => fileRef.current?.click()}
          disabled={loading}
          className="btn-outline"
        >
          <FileUp size={16} /> Файл таңдау
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".xlsx,.csv"
          onChange={importFile}
          className="hidden"
        />
      </div>

      {loading && <div className="text-sm text-neutral-400">Импортталуда...</div>}
      {msg && (
        <div className="text-sm text-brand-700 dark:text-brand-100">{msg}</div>
      )}
      {error && <div className="text-sm text-danger">{error}</div>}
    </div>
  );
}
