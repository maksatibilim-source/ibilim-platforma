"use client";
import { useRef, useState } from "react";
import { ImagePlus, Save } from "lucide-react";
import { api, ApiError } from "@/lib/client";
import type { SchoolDTO } from "@/lib/types";
import Logo from "./Logo";

// Суретті canvas арқылы 256px-ке кішірейтіп base64 қайтарады
function resizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas қатесі"));
        const scale = Math.min(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = reject;
      img.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function SchoolSettings({
  school,
  isAdmin,
  onSaved,
}: {
  school: SchoolDTO;
  isAdmin: boolean;
  onSaved: (s: SchoolDTO) => void;
}) {
  const [name, setName] = useState(school.name);
  const [logo, setLogo] = useState<string | null>(school.logo);
  const [sheetUrl, setSheetUrl] = useState(school.sheetUrl || "");
  const [sheetRange, setSheetRange] = useState(school.sheetRange || "");
  const [sheetYearStart, setSheetYearStart] = useState(
    school.sheetYearStart || ""
  );
  const [tgBotToken, setTgBotToken] = useState(school.tgBotToken || "");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await resizeImage(file);
      setLogo(data);
    } catch {
      setError("Сурет жүктелмеді");
    }
  }

  async function save() {
    setError("");
    setMsg("");
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        logo,
        sheetUrl: sheetUrl || null,
        sheetRange: sheetRange || null,
        sheetYearStart: sheetYearStart || null,
        tgBotToken: tgBotToken || null,
      };
      if (isAdmin) payload.name = name;
      await api.patch(`/api/schools/${school.id}`, payload);
      onSaved({
        ...school,
        name,
        logo,
        sheetUrl: sheetUrl || null,
        sheetRange: sheetRange || null,
        sheetYearStart: sheetYearStart || null,
        tgBotToken: tgBotToken || null,
      });
      setMsg("Сақталды");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Қате");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-5">
      <h1 className="mb-4 text-2xl font-bold">Баптаулар</h1>

      <div className="card space-y-5 p-6">
        {/* Логотип */}
        <div>
          <label className="label">Логотип</label>
          <div className="flex items-center gap-4">
            <Logo logo={logo} size={64} />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="btn-outline"
              >
                <ImagePlus size={16} /> Жүктеу
              </button>
              {logo && (
                <button
                  type="button"
                  onClick={() => setLogo(null)}
                  className="btn-outline"
                >
                  Өшіру
                </button>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={onFile}
              className="hidden"
            />
          </div>
        </div>

        {isAdmin && (
          <div>
            <label className="label">Мектеп атауы</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
            />
          </div>
        )}

        <div className="border-t border-black/5 pt-4 dark:border-white/5">
          <div className="mb-3 text-sm font-semibold">
            Google Sheets импорты
          </div>
          <div className="space-y-3">
            <div>
              <label className="label">Кесте сілтемесі</label>
              <input
                value={sheetUrl}
                onChange={(e) => setSheetUrl(e.target.value)}
                className="input"
                placeholder="https://docs.google.com/spreadsheets/d/..."
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Диапазон</label>
                <input
                  value={sheetRange}
                  onChange={(e) => setSheetRange(e.target.value)}
                  className="input"
                  placeholder="D2:P53"
                />
              </div>
              <div>
                <label className="label">Оқу жылының басы</label>
                <input
                  type="date"
                  value={sheetYearStart}
                  onChange={(e) => setSheetYearStart(e.target.value)}
                  className="input"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-black/5 pt-4 dark:border-white/5">
          <label className="label">Telegram бот токені</label>
          <input
            value={tgBotToken}
            onChange={(e) => setTgBotToken(e.target.value)}
            className="input"
            placeholder="123456:ABC-DEF..."
          />
          <p className="mt-1 text-xs text-neutral-400">
            Мектепке жеке бот немесе ортақ бот токенін қойыңыз.
          </p>
        </div>

        {error && <div className="text-sm text-danger">{error}</div>}
        {msg && (
          <div className="text-sm text-brand-700 dark:text-brand-100">{msg}</div>
        )}

        <div className="flex justify-end">
          <button onClick={save} disabled={saving} className="btn-primary">
            <Save size={16} />
            {saving ? "Сақталуда..." : "Сақтау"}
          </button>
        </div>
      </div>
    </div>
  );
}
