"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "../Icon";
import ProductCard from "../ProductCard";
import { slugify, formatMKD } from "@/lib/format";
import { DESIGNERS, PRODUCT_TYPES } from "@/data/productOptions";
import type { ProductFormValues } from "@/lib/productAdmin";

type FormState = {
  name: string;
  slug: string;
  type: string;
  designer: string;
  description: string;
  shortDescription: string;
  badge: string;
  regularPrice: string;
  salePrice: string;
  images: string[];
  features: string[];
  active: boolean;
  featured: boolean;
  sortOrder: string;
};

const BADGE_SUGGESTIONS = ["НОВО", "НАЈПРОДАВАНО", "ПРЕМИУМ", "ОГРАНИЧЕНО"];

const EMPTY: FormState = {
  name: "",
  slug: "",
  type: "plastic",
  designer: "card",
  description: "",
  shortDescription: "",
  badge: "",
  regularPrice: "",
  salePrice: "",
  images: [],
  features: ["Плаќање при достава - без онлајн плаќање", "Достава низ цела Северна Македонија за 3-5 дена"],
  active: true,
  featured: true,
  sortOrder: "10",
};

function fromValues(v: ProductFormValues): FormState {
  return {
    name: v.name,
    slug: v.slug,
    type: v.type,
    designer: v.designer,
    description: v.description,
    shortDescription: v.shortDescription,
    badge: v.badge,
    regularPrice: String(v.regularPrice),
    salePrice: v.salePrice === null ? "" : String(v.salePrice),
    images: v.images,
    features: v.features.length ? v.features : [""],
    active: v.active,
    featured: v.featured,
    sortOrder: String(v.sortOrder),
  };
}

type Uploading = { id: string; name: string; progress: number; error?: string };

export default function ProductForm({ initial, nextSortOrder = 10 }: { initial?: ProductFormValues; nextSortOrder?: number }) {
  const router = useRouter();
  const isEdit = !!initial;
  const [form, setForm] = useState<FormState>(() => (initial ? fromValues(initial) : { ...EMPTY, sortOrder: String(nextSortOrder) }));
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<{ text: string; field: string | null } | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [uploads, setUploads] = useState<Uploading[]>([]);
  const [urlInput, setUrlInput] = useState("");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropActive, setDropActive] = useState(false);
  const [dirty, setDirty] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Show a confirmation after creating (edit page opened with ?created=1)
  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("created")) {
      setSaved("Продуктот е креиран ✓");
    }
  }, []);

  // Warn before leaving with unsaved changes
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
    setSaved(null);
    if (error?.field === key) setError(null);
  }

  function onName(name: string) {
    setForm((f) => ({ ...f, name, slug: slugTouched ? f.slug : slugify(name) }));
    setDirty(true);
    setSaved(null);
  }

  // ---------- pricing ----------
  const regular = Number(form.regularPrice) || 0;
  const sale = form.salePrice === "" ? null : Number(form.salePrice);
  const saleValid = sale === null || (sale > 0 && sale < regular);
  const discount = sale && regular && saleValid ? Math.round((1 - sale / regular) * 100) : 0;

  // ---------- images ----------
  function uploadFiles(list: FileList | File[]) {
    Array.from(list).forEach((file) => {
      const id = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setUploads((u) => [...u, { id, name: file.name, progress: 0 }]);
      const fd = new FormData();
      fd.append("files", file);
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/admin/products/upload");
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          setUploads((u) => u.map((x) => (x.id === id ? { ...x, progress: Math.round((e.loaded / e.total) * 100) } : x)));
        }
      };
      xhr.onload = () => {
        let data: { urls?: string[]; rejected?: Array<{ reason: string }>; error?: string } = {};
        try {
          data = JSON.parse(xhr.responseText);
        } catch {
          /* ignore */
        }
        if (xhr.status < 300 && data.urls?.length) {
          setForm((f) => ({ ...f, images: [...f.images, ...data.urls!] }));
          setDirty(true);
          setUploads((u) => u.filter((x) => x.id !== id));
        } else {
          const reason = data.rejected?.[0]?.reason || data.error || "Грешка при качување";
          setUploads((u) => u.map((x) => (x.id === id ? { ...x, error: reason } : x)));
        }
      };
      xhr.onerror = () => setUploads((u) => u.map((x) => (x.id === id ? { ...x, error: "Мрежна грешка" } : x)));
      xhr.send(fd);
    });
  }

  function moveImage(from: number, to: number) {
    if (to < 0 || to >= form.images.length || from === to) return;
    const next = [...form.images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    update("images", next);
  }

  function addImageUrl() {
    const url = urlInput.trim();
    if (!url) return;
    update("images", [...form.images, url]);
    setUrlInput("");
  }

  // ---------- features ----------
  function setFeature(i: number, v: string) {
    update("features", form.features.map((f, idx) => (idx === i ? v : f)));
  }

  // ---------- save ----------
  async function save() {
    setError(null);
    setSaved(null);
    if (!saleValid) {
      setError({ text: "Акциската цена мора да биде помала од редовната", field: "salePrice" });
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      regularPrice: form.regularPrice,
      salePrice: form.salePrice === "" ? null : form.salePrice,
      sortOrder: form.sortOrder || "0",
    };
    const res = await fetch(isEdit ? `/api/admin/products/${initial!.id}` : "/api/admin/products", {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);

    if (!res.ok) {
      setError({ text: data.error || "Грешка при зачувување", field: data.field ?? null });
      if (data.field) document.getElementById(`field-${data.field}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setDirty(false);
    if (isEdit) {
      setSaved("Промените се зачувани ✓");
      router.refresh();
    } else {
      router.replace(`/admin/products/${data.product.id}?created=1`);
    }
  }

  async function remove() {
    if (!isEdit) return;
    if (!confirm(`Трајно избриши „${form.name}“?\n\nПретходните нарачки остануваат зачувани.`)) return;
    const res = await fetch(`/api/admin/products/${initial!.id}`, { method: "DELETE" });
    if (res.ok) {
      setDirty(false);
      router.push("/admin/products");
      router.refresh();
    } else {
      const d = await res.json().catch(() => null);
      setError({ text: d?.error || "Грешка при бришење", field: null });
    }
  }

  const preview = useMemo(
    () => ({
      slug: form.slug,
      name: form.name,
      price: String(sale && saleValid ? sale : regular),
      oldPrice: sale && saleValid ? String(regular) : null,
      images: form.images,
      shortDescription: form.shortDescription,
      badge: form.badge,
    }),
    [form, sale, saleValid, regular],
  );

  const fieldBorder = (f: string) => (error?.field === f ? { borderColor: "#c0392b" } : undefined);
  const selectedType = PRODUCT_TYPES.find((t) => t.id === form.type);

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-8 items-start">
      {/* ================= LEFT: form ================= */}
      <div className="grid gap-6">
        {/* Images */}
        <Section title="Слики" subtitle="Првата слика е главна (се прикажува на картичката во продавницата). Влечи за редослед.">
          <label
            className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed cursor-pointer py-8 transition-colors"
            style={{ borderColor: dropActive ? "var(--primary)" : "var(--line)", background: dropActive ? "var(--primary-tint)" : "var(--card-bg)" }}
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes("Files")) {
                e.preventDefault();
                setDropActive(true);
              }
            }}
            onDragLeave={() => setDropActive(false)}
            onDrop={(e) => {
              if (!e.dataTransfer.files.length) return;
              e.preventDefault();
              setDropActive(false);
              uploadFiles(e.dataTransfer.files);
            }}
          >
            <Icon name="save" size={22} className="text-[var(--primary)]" />
            <span className="text-sm font-semibold">Кликни или влечи слики тука</span>
            <span className="text-xs text-[var(--ink-lightest)]">PNG · WebP · JPG · SVG · повеќе одеднаш · се чуваат во оригинална форма</span>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) uploadFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </label>

          {uploads.length > 0 && (
            <div className="grid gap-2 mt-4">
              {uploads.map((u) => (
                <div key={u.id}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="truncate">{u.name}</span>
                    <span style={{ color: u.error ? "#c0392b" : "var(--ink-soft)" }}>{u.error || `${u.progress}%`}</span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--pill-neutral-bg)" }}>
                    <div className="h-full" style={{ width: `${u.progress}%`, background: u.error ? "#c0392b" : "var(--primary)" }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {form.images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mt-4">
              {form.images.map((src, i) => (
                <div
                  key={`${src}-${i}`}
                  draggable
                  onDragStart={() => setDragIndex(i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIndex !== null) moveImage(dragIndex, i);
                    setDragIndex(null);
                  }}
                  onDragEnd={() => setDragIndex(null)}
                  className="relative rounded-xl overflow-hidden border-2 cursor-move group"
                  style={{
                    borderColor: i === 0 ? "var(--primary)" : "var(--line)",
                    opacity: dragIndex === i ? 0.4 : 1,
                    background: "repeating-conic-gradient(var(--pill-neutral-bg) 0% 25%, var(--card-bg) 0% 50%) 50% / 14px 14px",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="w-full aspect-square object-contain" draggable={false} />
                  {i === 0 && (
                    <span className="absolute top-1.5 left-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full text-white" style={{ background: "var(--primary)" }}>
                      ГЛАВНА
                    </span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 p-1.5" style={{ background: "rgba(39,40,41,0.78)" }}>
                    <div className="flex gap-1">
                      <MiniBtn label="Лево" onClick={() => moveImage(i, i - 1)} disabled={i === 0}>‹</MiniBtn>
                      <MiniBtn label="Десно" onClick={() => moveImage(i, i + 1)} disabled={i === form.images.length - 1}>›</MiniBtn>
                    </div>
                    {i !== 0 && (
                      <MiniBtn label="Постави како главна" onClick={() => moveImage(i, 0)}>★</MiniBtn>
                    )}
                    <MiniBtn label="Отстрани" onClick={() => update("images", form.images.filter((_, idx) => idx !== i))}>✕</MiniBtn>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-2 mt-4">
            <input
              className="input-field"
              style={{ fontSize: "0.85rem" }}
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addImageUrl();
                }
              }}
              placeholder="или внеси линк до постоечка слика, пр. /uploads/slika.webp"
            />
            <button type="button" className="btn btn-outline shrink-0" style={{ padding: "10px 16px", fontSize: "0.8rem" }} onClick={addImageUrl}>
              Додади
            </button>
          </div>
        </Section>

        {/* Basics */}
        <Section title="Основни информации">
          <div className="grid gap-4">
            <div id="field-name">
              <label className="label-field">Име на продукт *</label>
              <input className="input-field" style={fieldBorder("name")} value={form.name} onChange={(e) => onName(e.target.value)} placeholder="пр. SMART картичка" />
            </div>

            <div id="field-slug">
              <label className="label-field">URL адреса *</label>
              <div className="flex items-center rounded-[10px] border-[1.5px] overflow-hidden" style={{ borderColor: error?.field === "slug" ? "#c0392b" : "var(--line)" }}>
                <span className="px-3 text-xs text-[var(--ink-lightest)] whitespace-nowrap" style={{ background: "#f7f7f8", alignSelf: "stretch", display: "flex", alignItems: "center" }}>
                  /products/
                </span>
                <input
                  className="flex-1 px-3 py-3 text-[0.95rem] outline-none min-w-0"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    update("slug", slugify(e.target.value.replace(/\s/g, "-")) || e.target.value.toLowerCase());
                  }}
                  placeholder="smart-kartichka"
                />
                {slugTouched && (
                  <button
                    type="button"
                    className="px-3 text-xs font-semibold text-[var(--primary)]"
                    onClick={() => {
                      setSlugTouched(false);
                      update("slug", slugify(form.name));
                    }}
                    title="Генерирај од името"
                  >
                    ↺ од име
                  </button>
                )}
              </div>
            </div>

            <div id="field-type">
              <label className="label-field">Тип на продукт *</label>
              <div className="flex flex-wrap gap-2">
                {PRODUCT_TYPES.map((t) => (
                  <Chip key={t.id} active={form.type === t.id} onClick={() => update("type", t.id)}>
                    {t.label}
                  </Chip>
                ))}
              </div>
              {selectedType && "hint" in selectedType && (
                <p className="text-xs mt-2 rounded-lg px-3 py-2" style={{ background: "var(--primary-tint)", color: "var(--primary-dark)" }}>
                  {selectedType.hint}
                </p>
              )}
            </div>

            <div id="field-shortDescription">
              <div className="flex justify-between">
                <label className="label-field">Краток опис (под насловот на картичката)</label>
                <span className="text-[11px] text-[var(--ink-lightest)]">{form.shortDescription.length}/255</span>
              </div>
              <input
                className="input-field"
                maxLength={255}
                value={form.shortDescription}
                onChange={(e) => update("shortDescription", e.target.value)}
                placeholder="пр. PVC картичка со NFC чип и QR код"
              />
            </div>

            <div id="field-badge">
              <label className="label-field">Ознака (опционално)</label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  className="input-field"
                  style={{ maxWidth: 220 }}
                  maxLength={32}
                  value={form.badge}
                  onChange={(e) => update("badge", e.target.value.toUpperCase())}
                  placeholder="пр. НОВО"
                />
                {BADGE_SUGGESTIONS.map((b) => (
                  <Chip key={b} small active={form.badge === b} onClick={() => update("badge", form.badge === b ? "" : b)}>
                    {b}
                  </Chip>
                ))}
              </div>
              <p className="text-[11px] text-[var(--ink-lightest)] mt-1">„АКЦИЈА“ се додава автоматски кога има акциска цена.</p>
            </div>
          </div>
        </Section>

        {/* Description */}
        <Section title="Опис *" subtitle="Целосниот опис на страницата на продуктот.">
          <div id="field-description">
            <textarea
              className="input-field"
              style={{ ...fieldBorder("description"), minHeight: 160, lineHeight: 1.6 }}
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
              placeholder="Опиши го продуктот - материјал, предности, што добива купувачот..."
            />
            <p className="text-[11px] text-[var(--ink-lightest)] mt-1 text-right">{form.description.length} знаци</p>
          </div>
        </Section>

        {/* Pricing */}
        <Section title="Цени">
          <div className="grid sm:grid-cols-2 gap-4">
            <div id="field-regularPrice">
              <label className="label-field">Редовна цена (ден) *</label>
              <input
                className="input-field"
                style={fieldBorder("regularPrice")}
                type="number"
                min={0}
                step="1"
                inputMode="decimal"
                value={form.regularPrice}
                onChange={(e) => update("regularPrice", e.target.value)}
                placeholder="1199"
              />
            </div>
            <div id="field-salePrice">
              <label className="label-field">Акциска цена (ден)</label>
              <div className="flex gap-2">
                <input
                  className="input-field"
                  style={!saleValid || error?.field === "salePrice" ? { borderColor: "#c0392b" } : undefined}
                  type="number"
                  min={0}
                  step="1"
                  inputMode="decimal"
                  value={form.salePrice}
                  onChange={(e) => update("salePrice", e.target.value)}
                  placeholder="празно = без акција"
                />
                {form.salePrice !== "" && (
                  <button type="button" className="btn btn-outline shrink-0" style={{ padding: "10px 12px", fontSize: "0.75rem" }} onClick={() => update("salePrice", "")}>
                    Отстрани
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="mt-4 rounded-xl px-4 py-3 text-sm flex flex-wrap items-center gap-x-3 gap-y-1" style={{ background: "var(--cream)" }}>
            {!saleValid ? (
              <span style={{ color: "#c0392b" }}>Акциската цена мора да биде помала од редовната.</span>
            ) : sale ? (
              <>
                <span>Купувачот плаќа <strong>{formatMKD(sale)}</strong></span>
                <span className="line-through text-[var(--ink-lightest)]">{formatMKD(regular)}</span>
                <span className="font-bold px-2 py-0.5 rounded-full text-white text-xs" style={{ background: "#c0392b" }}>-{discount}%</span>
                <span className="text-[var(--ink-soft)]">заштеда {formatMKD(regular - sale)}</span>
              </>
            ) : (
              <span>Купувачот плаќа <strong>{formatMKD(regular)}</strong> · без акција</span>
            )}
          </div>
        </Section>

        {/* Designer */}
        <Section title="Дизајнер" subtitle="Кој уредувач се отвора кога купувачот ќе кликне „Персонализирај“.">
          <div className="grid sm:grid-cols-2 gap-3">
            {DESIGNERS.map((d) => {
              const active = form.designer === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => update("designer", d.id)}
                  className="flex items-start gap-3 text-left rounded-xl border-2 p-4 transition-colors"
                  style={{ borderColor: active ? "var(--primary)" : "var(--line)", background: active ? "var(--primary-tint)" : "var(--card-bg)" }}
                >
                  <DesignerGlyph id={d.id} />
                  <span>
                    <span className="block font-bold text-sm">{d.label}</span>
                    <span className="block text-xs text-[var(--ink-soft)] mt-0.5">{d.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Section>

        {/* Features */}
        <Section title="Карактеристики / предности" subtitle="Листа со штиклирања на страницата на продуктот. Празните редови се игнорираат.">
          <div className="grid gap-2">
            {form.features.map((f, i) => (
              <div key={i} className="flex gap-2 items-center">
                <Icon name="check" size={16} className="text-[var(--primary)] shrink-0" />
                <input className="input-field" style={{ fontSize: "0.9rem" }} value={f} onChange={(e) => setFeature(i, e.target.value)} placeholder="пр. Водоотпорна површина" />
                <button
                  type="button"
                  className="btn btn-outline shrink-0"
                  style={{ padding: "8px 11px" }}
                  onClick={() => update("features", form.features.filter((_, idx) => idx !== i))}
                  aria-label="Отстрани"
                >
                  <Icon name="close" size={13} />
                </button>
              </div>
            ))}
          </div>
          {form.features.length < 20 && (
            <button type="button" className="btn btn-outline mt-3" style={{ padding: "8px 16px", fontSize: "0.8rem" }} onClick={() => update("features", [...form.features, ""])}>
              + Додади карактеристика
            </button>
          )}
        </Section>

        {/* Visibility */}
        <Section title="Видливост">
          <div className="grid sm:grid-cols-3 gap-4 items-start">
            <Toggle label="Активен" hint="Видлив во продавницата" value={form.active} onChange={(v) => update("active", v)} />
            <Toggle label="На почетна" hint="Се прикажува на почетната" value={form.featured} onChange={(v) => update("featured", v)} />
            <div>
              <label className="label-field">Редослед</label>
              <input className="input-field" type="number" min={0} value={form.sortOrder} onChange={(e) => update("sortOrder", e.target.value)} />
              <p className="text-[11px] text-[var(--ink-lightest)] mt-1">Помал број = порано во листата</p>
            </div>
          </div>
        </Section>
      </div>

      {/* ================= RIGHT: preview + actions ================= */}
      <aside className="lg:sticky lg:top-24 grid gap-4">
        <div className="card-surface p-5" style={{ transform: "none" }}>
          <p className="label-field mb-3">Преглед во продавницата</p>
          <div className="pointer-events-none">
            <ProductCard product={preview} disableLink />
          </div>
          <div className="flex flex-wrap gap-1.5 mt-4">
            <StatusPill on={form.active} on_="Активен" off="Скриен" />
            <StatusPill on={form.featured} on_="На почетна" off="Не е на почетна" />
            <StatusPill on={form.designer !== "none"} on_={`Дизајнер: ${DESIGNERS.find((d) => d.id === form.designer)?.label}`} off="Без дизајнер" />
          </div>
        </div>

        <div className="card-surface p-5 grid gap-3" style={{ transform: "none" }}>
          {error && (
            <p className="text-sm rounded-lg px-3 py-2" style={{ background: "#fdecea", color: "#c0392b" }}>
              {error.text}
            </p>
          )}
          {saved && (
            <p className="text-sm rounded-lg px-3 py-2" style={{ background: "#e8f7ee", color: "#1e7a44" }}>
              {saved}
            </p>
          )}
          <button type="button" onClick={save} disabled={saving || uploads.some((u) => !u.error)} className="btn btn-primary btn-block">
            {saving ? "Се зачувува..." : isEdit ? "Зачувај промени" : "Креирај продукт"}
          </button>
          {dirty && !saving && <p className="text-[11px] text-center text-[var(--ink-lightest)]">Имаш незачувани промени</p>}
          <Link href="/admin/products" className="btn btn-outline btn-block">
            Назад кон продукти
          </Link>
          {isEdit && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <Link href={`/products/${initial!.slug}`} target="_blank" className="btn btn-outline" style={{ padding: "10px 12px", fontSize: "0.8rem" }}>
                  Види на сајт
                </Link>
                {form.designer !== "none" ? (
                  <Link href={`/designer/${initial!.slug}`} target="_blank" className="btn btn-outline" style={{ padding: "10px 12px", fontSize: "0.8rem" }}>
                    Отвори дизајнер
                  </Link>
                ) : (
                  <span />
                )}
              </div>
              <button type="button" onClick={remove} className="btn btn-block" style={{ background: "#fdecea", color: "#c0392b" }}>
                <Icon name="close" size={15} /> Избриши продукт
              </button>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

/* ---------------- small UI pieces ---------------- */

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="card-surface p-6" style={{ transform: "none" }}>
      <h2 className="font-bold text-lg" style={{ fontFamily: "var(--font-heading)" }}>{title}</h2>
      {subtitle && <p className="text-xs text-[var(--ink-soft)] mt-1">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Chip({ active, onClick, children, small }: { active: boolean; onClick: () => void; children: React.ReactNode; small?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border-2 font-semibold transition-colors"
      style={{
        padding: small ? "4px 10px" : "7px 14px",
        fontSize: small ? "0.7rem" : "0.8rem",
        borderColor: active ? "var(--primary)" : "var(--line)",
        background: active ? "var(--primary-tint)" : "var(--card-bg)",
        color: active ? "var(--primary-dark)" : "var(--ink)",
      }}
    >
      {children}
    </button>
  );
}

function MiniBtn({ children, onClick, label, disabled }: { children: React.ReactNode; onClick: () => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="text-white text-xs font-bold rounded-md flex items-center justify-center disabled:opacity-30"
      style={{ width: 24, height: 22, background: "rgba(255,255,255,0.14)" }}
    >
      {children}
    </button>
  );
}

function Toggle({ label, hint, value, onChange }: { label: string; hint: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!value)} className="flex items-start gap-3 text-left" aria-pressed={value}>
      <span className="relative inline-block rounded-full transition-colors shrink-0 mt-0.5" style={{ width: 40, height: 23, background: value ? "var(--primary)" : "#d6d6d8" }}>
        <span className="absolute top-[2.5px] rounded-full bg-white shadow transition-all" style={{ width: 18, height: 18, left: value ? 19.5 : 2.5 }} />
      </span>
      <span>
        <span className="block text-sm font-bold">{label}</span>
        <span className="block text-xs text-[var(--ink-soft)]">{hint}</span>
      </span>
    </button>
  );
}

function StatusPill({ on, on_, off }: { on: boolean; on_: string; off: string }) {
  return (
    <span
      className="text-[11px] font-semibold px-2.5 py-1 rounded-full"
      style={on ? { background: "var(--primary-tint)", color: "var(--primary-dark)" } : { background: "var(--pill-neutral-bg)", color: "var(--ink-soft)" }}
    >
      {on ? on_ : off}
    </span>
  );
}

function DesignerGlyph({ id }: { id: string }) {
  const base = { background: "var(--ink)", flexShrink: 0 } as React.CSSProperties;
  if (id === "sticker") return <span style={{ ...base, width: 34, height: 34, borderRadius: "50%" }} />;
  if (id === "stand")
    return (
      <span className="flex flex-col items-center shrink-0" style={{ width: 34 }}>
        <span style={{ ...base, width: 24, height: 30, borderRadius: 4 }} />
        <span style={{ ...base, width: 30, height: 4, borderRadius: 2, marginTop: 2 }} />
      </span>
    );
  if (id === "none")
    return (
      <span className="flex items-center justify-center shrink-0 rounded-lg" style={{ width: 34, height: 34, background: "var(--pill-neutral-bg)" }}>
        <Icon name="cart" size={16} />
      </span>
    );
  return (
    <span
      style={{
        ...base,
        width: 34,
        height: 22,
        borderRadius: 4,
        marginTop: 6,
        background: id === "metal-card" ? "linear-gradient(135deg,#c9ccd1,#8b8f96 50%,#c9ccd1)" : "var(--ink)",
      }}
    />
  );
}
