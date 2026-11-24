"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import AdminNav from "@/components/admin/AdminNav";

type FileEntry = {
  name: string;
  originalName: string;
  size: number;
  type: string;
  uploadedAt: string;
  note: string;
};

type Pending = { id: string; name: string; progress: number; error?: string };

function fmtSize(b: number) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(2)} MB`;
}

const isImage = (f: FileEntry) =>
  f.type.startsWith("image/") || /\.(png|webp|jpe?g|gif|svg|avif)$/i.test(f.name);

export default function UploadsPage() {
  const [files, setFiles] = useState<FileEntry[] | null>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [batchNote, setBatchNote] = useState("");
  const [dragging, setDragging] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/uploads", { cache: "no-store" });
    if (res.status === 403) {
      setForbidden(true);
      setFiles([]);
      return;
    }
    const d = await res.json();
    setFiles(d.files || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function uploadOne(file: File) {
    const id = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setPending((p) => [...p, { id, name: file.name, progress: 0 }]);

    const fd = new FormData();
    fd.append("files", file);
    fd.append("note", batchNote);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/uploads");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        const pct = Math.round((e.loaded / e.total) * 100);
        setPending((p) => p.map((x) => (x.id === id ? { ...x, progress: pct } : x)));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const res = JSON.parse(xhr.responseText);
        if (res.rejected?.length) {
          setPending((p) => p.map((x) => (x.id === id ? { ...x, error: res.rejected[0].reason } : x)));
        } else {
          setPending((p) => p.filter((x) => x.id !== id));
        }
        load();
      } else {
        let msg = "Грешка";
        try {
          msg = JSON.parse(xhr.responseText).error || msg;
        } catch {
          /* ignore */
        }
        setPending((p) => p.map((x) => (x.id === id ? { ...x, error: msg } : x)));
      }
    };
    xhr.onerror = () => setPending((p) => p.map((x) => (x.id === id ? { ...x, error: "Мрежна грешка" } : x)));
    xhr.send(fd);
  }

  function handleFiles(list: FileList | null) {
    if (!list) return;
    Array.from(list).forEach(uploadOne);
  }

  async function saveNote(name: string, note: string) {
    await fetch("/api/admin/uploads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, note }),
    });
    load();
  }

  async function remove(name: string) {
    if (!confirm(`Избриши ${name}?`)) return;
    await fetch(`/api/admin/uploads?name=${encodeURIComponent(name)}`, { method: "DELETE" });
    load();
  }

  if (forbidden) {
    return (
      <main className="section">
        <div className="container-app max-w-md text-center card-surface p-10">
          <h1 className="font-extrabold text-2xl mb-3" style={{ fontFamily: "var(--font-heading)" }}>Потребен е админ пристап</h1>
          <Link href="/login?next=/admin/uploads" className="btn btn-primary">Најави се како администратор</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="section">
      <div className="container-app max-w-5xl">
        <AdminNav />
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <p className="eyebrow mb-2">Датотеки</p>
            <h1 className="font-extrabold text-3xl" style={{ fontFamily: "var(--font-heading)" }}>Универзално качување</h1>
            <p className="text-sm text-[var(--ink-soft)] mt-2 max-w-2xl">
              Качи било каква датотека - PNG, WebP, JPG, SVG, PDF, видео, фонтови, ZIP. Се зачувува
              <strong> во оригинална форма</strong> (без конверзија или компресија) во папката <code>uploads/</code> на проектот.
              Напиши белешка до секоја слика што треба да се направи со неа.
            </p>
          </div>
          <Link href="/admin" className="btn btn-outline">Назад кон админ</Link>
        </div>

        {/* Batch note */}
        <div className="card-surface p-5 mb-4">
          <label className="label-field">Белешка за следното качување (опционално)</label>
          <input
            className="input-field"
            value={batchNote}
            onChange={(e) => setBatchNote(e.target.value)}
            placeholder="пр. „hero слика за почетна“ или „лого за footer“"
          />
        </div>

        {/* Drop zone */}
        <label
          className="flex flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed cursor-pointer py-14 mb-8 transition-colors"
          style={{
            borderColor: dragging ? "var(--primary)" : "var(--line)",
            background: dragging ? "var(--primary-tint)" : "var(--card-bg)",
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
        >
          <span className="flex items-center justify-center rounded-2xl" style={{ width: 60, height: 60, background: "var(--primary-tint)" }}>
            <Icon name="save" size={28} className="text-[var(--primary)]" />
          </span>
          <span className="font-bold" style={{ fontFamily: "var(--font-heading)" }}>Кликни или влечи датотеки тука</span>
          <span className="text-xs text-[var(--ink-lightest)]">Повеќе датотеки одеднаш · било кој формат · до 100MB по датотека</span>
          <input ref={inputRef} type="file" multiple className="hidden" onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />
        </label>

        {/* In-progress */}
        {pending.length > 0 && (
          <div className="card-surface p-5 mb-8 grid gap-3">
            {pending.map((p) => (
              <div key={p.id}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold truncate">{p.name}</span>
                  <span style={{ color: p.error ? "#c0392b" : "var(--ink-soft)" }}>{p.error ? p.error : `${p.progress}%`}</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--pill-neutral-bg)" }}>
                  <div className="h-full transition-all" style={{ width: `${p.progress}%`, background: p.error ? "#c0392b" : "var(--primary)" }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Library */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-xl" style={{ fontFamily: "var(--font-heading)" }}>Качени датотеки</h2>
          <span className="text-sm text-[var(--ink-soft)]">{files?.length ?? 0} вкупно</span>
        </div>

        {files === null ? (
          <p className="text-sm text-[var(--ink-soft)]">Се вчитува...</p>
        ) : files.length === 0 ? (
          <div className="card-surface p-10 text-center text-sm text-[var(--ink-soft)]">Сè уште нема качени датотеки.</div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {files.map((f) => (
              <FileCard key={f.name} file={f} onSaveNote={saveNote} onDelete={remove} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

function FileCard({
  file,
  onSaveNote,
  onDelete,
}: {
  file: FileEntry;
  onSaveNote: (name: string, note: string) => void;
  onDelete: (name: string) => void;
}) {
  const [note, setNote] = useState(file.note);
  const [copied, setCopied] = useState(false);
  const url = `/uploads/${encodeURIComponent(file.name)}`;
  const dirty = note !== file.note;

  return (
    <div className="card-surface overflow-hidden flex flex-col" style={{ transform: "none" }}>
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-center"
        style={{
          height: 170,
          background:
            "repeating-conic-gradient(var(--pill-neutral-bg) 0% 25%, var(--card-bg) 0% 50%) 50% / 18px 18px",
        }}
      >
        {isImage(file) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={file.originalName} style={{ maxWidth: "90%", maxHeight: 150, objectFit: "contain" }} />
        ) : (
          <span className="text-xs font-bold uppercase px-3 py-2 rounded-lg" style={{ background: "var(--ink)", color: "#ffffff" }}>
            {file.name.split(".").pop()}
          </span>
        )}
      </a>

      <div className="p-4 flex flex-col gap-3 flex-1">
        <div>
          <p className="font-bold text-sm truncate" title={file.name}>{file.name}</p>
          <p className="text-[11px] text-[var(--ink-lightest)]">
            {fmtSize(file.size)} · {file.type} · {new Date(file.uploadedAt).toLocaleString("mk-MK")}
          </p>
          {file.originalName !== file.name && (
            <p className="text-[11px] text-[var(--ink-lightest)] truncate">оригинално: {file.originalName}</p>
          )}
        </div>

        <div>
          <label className="label-field">Што да се направи со оваа датотека?</label>
          <textarea
            className="input-field"
            rows={2}
            style={{ fontSize: "0.85rem" }}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="пр. стави ја во hero на почетна"
          />
          {dirty && (
            <button type="button" className="btn btn-dark mt-2" style={{ padding: "6px 14px", fontSize: "0.75rem" }} onClick={() => onSaveNote(file.name, note)}>
              Зачувај белешка
            </button>
          )}
        </div>

        <div className="flex gap-2 mt-auto">
          <button
            type="button"
            className="btn btn-outline flex-1"
            style={{ padding: "8px 10px", fontSize: "0.75rem" }}
            onClick={async () => {
              await navigator.clipboard.writeText(`${window.location.origin}${url}`);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? "Копирано ✓" : "Копирај линк"}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: "8px 12px", fontSize: "0.75rem", color: "#c0392b" }}
            onClick={() => onDelete(file.name)}
            aria-label="Избриши"
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
