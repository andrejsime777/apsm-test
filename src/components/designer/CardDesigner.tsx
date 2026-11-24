"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "../cart/CartContext";
import Icon from "../Icon";
import { formatMKD } from "@/lib/format";
import {
  CardFrontPreview,
  CardBackPreview,
  DesignState,
  DesignElementType,
  SurfaceShape,
  shapeOptions,
  CARD_RADIUS,
  qrVisibleOn,
} from "./CardPreview";
import SavedDesignsPicker from "./SavedDesignsPicker";
import QrControls from "./QrControls";
import { QR_DEFAULT_SIZE, QR_ID, clampQr, normalizeQr, type QrBox } from "./qr";

const bgPresets = ["#0b0f19", "#1c2333", "#F66A2D", "#0f3d3e", "#5c1a1a", "#ffffff", "var(--chip-bg)"];
const accentPresets = ["#F66A2D", "#ffffff", "#e63946", "#2a9d8f", "#8ecae6"];
const stickerOptions = ["⭐", "✨", "🔥", "💎", "👍", "🎯", "📱", "💼", "🚀", "🎨", "❤️", "🏆"];

const emptyFields: DesignState["fields"] = {
  fullName: "",
  position: "",
  company: "",
  phone: "",
  email: "",
  website: "",
  instagram: "",
  facebook: "",
  tiktok: "",
  whatsapp: "",
  viber: "",
};

type ProductLite = { id: number; slug: string; name: string; price: string | number; type: string; designer: string; image: string | null };

const modes: Array<{ id: DesignState["mode"]; label: string; icon: string }> = [
  { id: "info", label: "Внеси информации", icon: "user" },
  { id: "upload", label: "Прикачи дизајн", icon: "grid" },
  { id: "custom", label: "Персонализиран уредувач", icon: "brush" },
];

function defaultShapeFor(type: string): SurfaceShape {
  if (type === "sticker") return "circle";
  if (type === "stand") return "stand";
  return "card";
}

export default function CardDesigner({ product }: { product: ProductLite }) {
  const isMetal = product.designer === "metal-card";
  const isSticker = product.designer === "sticker";
  const isStand = product.designer === "stand";
  const singleSided = isSticker || isStand;
  const { addItem } = useCart();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [side, setSide] = useState<"front" | "back">("front");
  const [previewOpen, setPreviewOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const apply = () => setIsMobile(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const [quantity, setQuantity] = useState(1);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [snap, setSnap] = useState(false);
  const defaultQrPos = isSticker ? "center" : "bottom-right";
  const [design, setDesign] = useState<DesignState>({
    mode: singleSided ? "custom" : "info",
    shape: defaultShapeFor(product.designer),
    frontBg: "#0b0f19",
    backBg: "#0b0f19",
    accentColor: "#F66A2D",
    textColor: "#ffffff",
    logoUrl: null,
    frontImage: null,
    backImage: null,
    ...normalizeQr({ qrPosition: defaultQrPos, qrSize: QR_DEFAULT_SIZE, qrSide: "front" }, defaultShapeFor(product.designer)),
    fields: emptyFields,
    elements: [],
  });

  // Keep the card small enough on phones that editing controls stay reachable.
  const previewCompactWidth = isMobile ? (design.shape === "stand" ? 168 : 250) : 448;

  const price = useMemo(() => Number(product.price) * quantity, [product.price, quantity]);
  const selected = design.elements.find((e) => e.id === selectedId) || null;
  const sideElements = design.elements.filter((e) => e.side === side);

  function updateField(key: keyof DesignState["fields"], value: string) {
    setDesign((d) => ({ ...d, fields: { ...d.fields, [key]: value } }));
  }

  function readImageFile(file: File, cb: (dataUrl: string) => void) {
    const reader = new FileReader();
    reader.onload = () => cb(reader.result as string);
    reader.readAsDataURL(file);
  }

  function addElement(el: Omit<DesignElementType, "id">) {
    const id = `el-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const stack = design.elements.filter((e) => e.side === side).length;
    setDesign((d) => ({
      ...d,
      elements: [...d.elements, { ...el, id, y: el.y + stack * 6, x: el.x + stack * 3 }],
    }));
    setSelectedId(id);
  }

  function updateElement(id: string, patch: Partial<DesignElementType>) {
    setDesign((d) => ({ ...d, elements: d.elements.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
  }

  function removeElement(id: string) {
    setDesign((d) => ({ ...d, elements: d.elements.filter((e) => e.id !== id) }));
    setSelectedId(null);
  }

  function updateQr(box: QrBox) {
    setDesign((d) => ({ ...d, ...box }));
  }

  function moveElement(id: string, x: number, y: number) {
    setDesign((d) => ({ ...d, elements: d.elements.map((e) => (e.id === id ? { ...e, x, y } : e)) }));
  }

  function applySavedDesign(d: Partial<DesignState> & { name?: string }) {
    setDesign((cur) => ({
      ...cur,
      mode: (d.mode as DesignState["mode"]) || cur.mode,
      shape: (d.shape as SurfaceShape) || cur.shape,
      frontBg: d.frontBg || cur.frontBg,
      backBg: d.backBg || cur.backBg,
      accentColor: d.accentColor || cur.accentColor,
      textColor: d.textColor || cur.textColor,
      logoUrl: d.logoUrl ?? cur.logoUrl,
      frontImage: d.frontImage ?? cur.frontImage,
      backImage: d.backImage ?? cur.backImage,
      ...normalizeQr(
        {
          qrX: d.qrX ?? cur.qrX,
          qrY: d.qrY ?? cur.qrY,
          qrSize: d.qrSize ?? cur.qrSize,
          qrSide: d.qrSide ?? cur.qrSide,
        },
        (d.shape as SurfaceShape) || cur.shape,
      ),
      fields: { ...cur.fields, ...(d.fields || {}) },
      elements: d.elements ? [...d.elements] : cur.elements,
    }));
    setSelectedId(null);
  }

  function buildSnapshot() {
    return {
      name: design.fields.fullName || "Мој дизајн",
      mode: design.mode,
      shape: design.shape,
      frontBg: design.frontBg,
      backBg: design.backBg,
      accentColor: design.accentColor,
      textColor: design.textColor,
      logoUrl: design.logoUrl,
      frontImage: design.frontImage,
      backImage: design.backImage,
      qrX: design.qrX,
      qrY: design.qrY,
      qrSize: design.qrSize,
      qrSide: design.qrSide,
      fields: design.fields,
      elements: design.elements,
    };
  }

  function handleAddToCart() {
    addItem({
      productId: product.id,
      slug: product.slug,
      name: `${product.name} (персонализирана)`,
      price: Number(product.price),
      // The cart shows a live preview of `design`; this image is only the fallback.
      image: product.image || "",
      quantity,
      design: buildSnapshot(),
    });
    router.push("/cart");
  }

  async function handleSaveDesign() {
    setSaveMsg(null);
    const res = await fetch("/api/designs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: product.id, ...buildSnapshot() }),
    });
    if (res.status === 401) {
      setSaveMsg("Најавете се за да го зачувате дизајнот во вашиот профил.");
      return;
    }
    if (res.ok) {
      setSaveMsg("Дизајнот е зачуван во вашиот профил ✓");
    } else {
      setSaveMsg("Настана грешка. Обидете се повторно.");
    }
  }

  return (
    <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-12">
      <div className="flex flex-col gap-8 order-2 lg:order-1">
        <SavedDesignsPicker productType={product.designer} onUse={applySavedDesign} />

        {isSticker && (
          <Section title="Форма на стикерот">
            <div className="grid grid-cols-3 gap-3">
              {shapeOptions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setDesign((d) => ({ ...d, shape: s.id, ...clampQr(d, s.id) }))}
                  className="flex flex-col items-center gap-2 py-4 rounded-xl border-2 text-sm font-semibold transition-colors"
                  style={{
                    borderColor: design.shape === s.id ? "var(--primary)" : "var(--line)",
                    background: design.shape === s.id ? "var(--primary-tint)" : "var(--card-bg)",
                  }}
                >
                  <span
                    style={{
                      width: 34,
                      height: 34,
                      background: "var(--ink)",
                      borderRadius: s.id === "circle" ? "50%" : s.id === "rounded" ? 10 : 3,
                    }}
                  />
                  {s.label}
                </button>
              ))}
            </div>
          </Section>
        )}

        {/* Mode selector — icon stacked above label so the pair stays centered at any width */}
        <div className="card-surface p-3 grid grid-cols-3 gap-2">
          {modes.map((m) => {
            const active = design.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setDesign((d) => ({ ...d, mode: m.id }))}
                aria-pressed={active}
                className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl text-[13px] font-semibold leading-tight text-center transition-colors"
                style={{
                  background: active ? "var(--primary)" : "var(--chip-bg)",
                  color: active ? "#ffffff" : "var(--ink)",
                }}
              >
                <Icon name={m.icon} size={18} className="shrink-0" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {design.mode === "info" && (
          <>
            <Section title="1. Бои и лого">
              <div className="grid gap-5">
                <ColorRow label="Боја на предна страна" value={design.frontBg} presets={bgPresets} onChange={(c) => setDesign((d) => ({ ...d, frontBg: c }))} />
                <ColorRow label="Боја на задна страна" value={design.backBg} presets={bgPresets} onChange={(c) => setDesign((d) => ({ ...d, backBg: c }))} />
                <ColorRow label="Акцент боја" value={design.accentColor} presets={accentPresets} onChange={(c) => setDesign((d) => ({ ...d, accentColor: c }))} />
                <div>
                  <label className="label-field">Боја на текст</label>
                  <div className="flex gap-2">
                    {["#ffffff", "#0b0f19"].map((c) => (
                      <button
                        key={c}
                        onClick={() => setDesign((d) => ({ ...d, textColor: c }))}
                        className="rounded-full border-2 transition-transform hover:scale-110"
                        style={{ width: 32, height: 32, background: c, borderColor: design.textColor === c ? "var(--gold)" : "var(--line)" }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="label-field">Лого (PNG/JPG)</label>
                  <div className="flex items-center gap-4">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) readImageFile(f, (url) => setDesign((d) => ({ ...d, logoUrl: url })));
                      }}
                    />
                    <button type="button" className="btn btn-outline" onClick={() => fileInputRef.current?.click()}>
                      <Icon name="grid" size={16} /> Прикачи лого
                    </button>
                    {design.logoUrl && (
                      <button type="button" className="text-sm text-red-600 font-semibold" onClick={() => setDesign((d) => ({ ...d, logoUrl: null }))}>
                        Отстрани
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </Section>

            <Section title="2. Твоите информации">
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Име и Презиме" value={design.fields.fullName} onChange={(v) => updateField("fullName", v)} placeholder="Марко Марковски" />
                <Field label="Позиција" value={design.fields.position} onChange={(v) => updateField("position", v)} placeholder="Основач" />
                <Field label="Компанија" value={design.fields.company} onChange={(v) => updateField("company", v)} placeholder="Моја Фирма ДООЕЛ" />
                <Field label="Телефонски број" value={design.fields.phone} onChange={(v) => updateField("phone", v)} placeholder="+389 70 000 000" />
                <Field label="E-Mail" value={design.fields.email} onChange={(v) => updateField("email", v)} placeholder="ime@firma.mk" />
                <Field label="Веб сајт" value={design.fields.website} onChange={(v) => updateField("website", v)} placeholder="www.firma.mk" />
                <Field label="Instagram" value={design.fields.instagram} onChange={(v) => updateField("instagram", v)} placeholder="@firma" />
                <Field label="Facebook" value={design.fields.facebook} onChange={(v) => updateField("facebook", v)} placeholder="Firma" />
                <Field label="TikTok" value={design.fields.tiktok} onChange={(v) => updateField("tiktok", v)} placeholder="@firma" />
                <Field label="WhatsApp" value={design.fields.whatsapp} onChange={(v) => updateField("whatsapp", v)} placeholder="+389 70 000 000" />
                <Field label="Viber" value={design.fields.viber} onChange={(v) => updateField("viber", v)} placeholder="+389 70 000 000" />
              </div>
            </Section>
          </>
        )}

        {design.mode === "upload" && (
          <Section title="1. Прикачи го твојот дизајн">
            <div className={singleSided ? "max-w-sm" : "grid sm:grid-cols-2 gap-4"}>
              <UploadBox
                label={singleSided ? "Слика на стикерот / предна страна" : "Предна страна"}
                value={design.frontImage}
                onChange={(url) => setDesign((d) => ({ ...d, frontImage: url }))}
              />
              {!singleSided && (
                <UploadBox
                  label="Задна страна"
                  value={design.backImage}
                  onChange={(url) => setDesign((d) => ({ ...d, backImage: url }))}
                />
              )}
            </div>
            <p className="text-xs text-[var(--ink-soft)] mt-4">
              Твојот дизајн станува позадина на картичката. Подолу можеш да додадеш текст, стикери и слики врз него
              и да ја одбереш позицијата на QR кодот.
            </p>
          </Section>
        )}

        {design.mode !== "info" && (
          <>
            <Section title="1. Основна боја">
              <div className="grid gap-5">
                {singleSided ? (
                  <ColorRow label="Боја на стикерот" value={design.frontBg} presets={bgPresets} onChange={(c) => setDesign((d) => ({ ...d, frontBg: c, backBg: c }))} />
                ) : (
                  <>
                    <ColorRow label="Боја на предна страна" value={design.frontBg} presets={bgPresets} onChange={(c) => setDesign((d) => ({ ...d, frontBg: c }))} />
                    <ColorRow label="Боја на задна страна" value={design.backBg} presets={bgPresets} onChange={(c) => setDesign((d) => ({ ...d, backBg: c }))} />
                  </>
                )}
              </div>
            </Section>

            <Section title={`2. Додади елементи на ${side === "front" ? "предната" : "задната"} страна`}>
              <div className="grid gap-5">
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="btn btn-dark"
                    onClick={() =>
                      addElement({
                        type: "text",
                        side,
                        content: "Нов текст",
                        x: 50,
                        y: 50,
                        width: 60,
                        rotation: 0,
                        color: design.textColor,
                        fontSize: 20,
                        textLayout: "straight",
                        textRadius: 38,
                      })
                    }
                  >
                    <Icon name="brush" size={16} /> Додади текст
                  </button>
                  <button type="button" className="btn btn-outline" onClick={() => photoInputRef.current?.click()}>
                    <Icon name="grid" size={16} /> Додади слика
                  </button>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      readImageFile(f, (url) =>
                        addElement({
                          type: "photo",
                          side,
                          content: url,
                          x: 50,
                          y: 50,
                          width: 40,
                          rotation: 0,
                          color: "#ffffff",
                          fontSize: 20,
                        }),
                      );
                      e.target.value = "";
                    }}
                  />
                </div>

                <div>
                  <p className="label-field">Стикери</p>
                  <div className="flex flex-wrap gap-2">
                    {stickerOptions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        className="text-2xl rounded-xl border transition-transform hover:scale-110"
                        style={{ borderColor: "var(--line)", background: "var(--chip-bg)", width: 48, height: 48 }}
                        onClick={() =>
                          addElement({
                            type: "sticker",
                            side,
                            content: s,
                            x: 50,
                            y: 50,
                            width: 20,
                            rotation: 0,
                            color: "#ffffff",
                            fontSize: 40,
                          })
                        }
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </Section>

            {selected && (
              <Section title="3. Уреди го избраниот елемент">
                <div className="grid gap-5">
                  {selected.type === "text" && (
                    <>
                      <div>
                        <label className="label-field">Текст</label>
                        <input
                          className="input-field"
                          value={selected.content}
                          onChange={(e) => updateElement(selected.id, { content: e.target.value })}
                        />
                      </div>
                      {isSticker && (
                      <div className="rounded-xl p-3" style={{ background: "var(--primary-tint)" }}>
                        <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selected.textLayout === "circle"}
                            onChange={(e) => updateElement(selected.id, { textLayout: e.target.checked ? "circle" : "straight", textRadius: selected.textRadius ?? 38 })}
                            className="w-4 h-4 accent-[#F66A2D]"
                          />
                          Текст во круг
                        </label>
                        {selected.textLayout === "circle" && (
                          <>
                            <p className="text-xs text-[var(--ink-soft)] mt-2">Постави го центарот на текстот околу лого, слика или стикер. Радиус: {selected.textRadius ?? 38}%</p>
                            <input
                              type="range"
                              min={22}
                              max={48}
                              value={selected.textRadius ?? 38}
                              onChange={(e) => updateElement(selected.id, { textRadius: Number(e.target.value) })}
                              className="w-full mt-2"
                            />
                          </>
                        )}
                      </div>
                    )}
                    </>
                  )}
                  {selected.type === "sticker" && (
                    <div>
                      <p className="label-field">Смени стикер</p>
                      <div className="flex flex-wrap gap-2">
                        {stickerOptions.map((s) => (
                          <button
                            key={s}
                            type="button"
                            className="text-2xl rounded-xl border transition-transform hover:scale-110"
                            style={{
                              borderColor: selected.content === s ? "var(--gold)" : "var(--line)",
                              background: selected.content === s ? "var(--primary-tint)" : "var(--chip-bg)",
                              width: 44,
                              height: 44,
                            }}
                            onClick={() => updateElement(selected.id, { content: s })}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {selected.type === "photo" && (
                    <div>
                      <p className="label-field">Големина на сликата</p>
                      <input
                        type="range"
                        min={10}
                        max={90}
                        value={selected.width}
                        onChange={(e) => updateElement(selected.id, { width: Number(e.target.value) })}
                      />
                    </div>
                  )}
                  {(selected.type === "text" || selected.type === "sticker") && (
                    <>
                      <div>
                        <p className="label-field">Боја</p>
                        <div className="flex gap-2">
                          {["#ffffff", "#0b0f19", "#F66A2D", "#e63946", "#2a9d8f"].map((c) => (
                            <button
                              key={c}
                              type="button"
                              className="rounded-full border-2 transition-transform hover:scale-110"
                              style={{ width: 28, height: 28, background: c, borderColor: selected.color === c ? "var(--gold)" : "var(--line)" }}
                              onClick={() => updateElement(selected.id, { color: c })}
                            />
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="label-field">Големина: {selected.fontSize}px</p>
                        <input
                          type="range"
                          min={10}
                          max={64}
                          value={selected.fontSize}
                          onChange={(e) => updateElement(selected.id, { fontSize: Number(e.target.value) })}
                        />
                      </div>
                    </>
                  )}
                  <div>
                    <p className="label-field">Ротација: {selected.rotation}°</p>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={selected.rotation}
                      onChange={(e) => updateElement(selected.id, { rotation: Number(e.target.value) })}
                    />
                  </div>
                  <button type="button" className="btn btn-outline" onClick={() => removeElement(selected.id)}>
                    <Icon name="close" size={16} /> Избриши елемент
                  </button>
                </div>
              </Section>
            )}
          </>
        )}

        {/* QR — every mode. Position/size are set on the preview itself. */}
        <Section title="QR код">
          <QrControls
            qrSide={design.qrSide}
            singleSided={singleSided}
            onChange={(qrSide) => setDesign((d) => ({ ...d, qrSide }))}
          />
        </Section>
      </div>

      {/* Mobile action bar (desktop keeps the one inside the preview column) */}
      <div className="order-3 lg:hidden card-surface p-5">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm font-semibold text-[var(--ink-soft)]">Количина</span>
          <div className="flex items-center gap-3">
            <button className="w-8 h-8 rounded-full border flex items-center justify-center" style={{ borderColor: "var(--line)" }} onClick={() => setQuantity((q) => Math.max(1, q - 1))}>-</button>
            <span className="w-6 text-center font-semibold">{quantity}</span>
            <button className="w-8 h-8 rounded-full border flex items-center justify-center" style={{ borderColor: "var(--line)" }} onClick={() => setQuantity((q) => q + 1)}>+</button>
          </div>
        </div>
        <div className="flex items-center justify-between mb-5">
          <span className="text-sm font-semibold text-[var(--ink-soft)]">Вкупно</span>
          <span className="text-xl font-extrabold">{formatMKD(price)}</span>
        </div>
        <button onClick={handleAddToCart} className="btn btn-primary btn-block mb-3">
          <Icon name="cart" size={18} /> Додади во кошничка
        </button>
        <button onClick={handleSaveDesign} className="btn btn-outline btn-block">
          <Icon name="save" size={18} /> Зачувај дизајн во профил
        </button>
        {saveMsg && <p className="text-xs text-center mt-3 text-[var(--ink-soft)]">{saveMsg}</p>}
      </div>

      {/* Preview column – sticky bar on mobile so the product stays visible */}
      <div className="order-1 lg:order-2 sticky top-[76px] z-40 lg:static lg:z-auto -mx-5 px-5 lg:mx-0 lg:px-0 bg-[var(--navbar-bg)] backdrop-blur-md lg:bg-transparent lg:backdrop-blur-none border-b lg:border-0 border-[var(--line)] pb-3 pt-3 lg:pt-0 lg:pb-0 shadow-[0_6px_18px_rgba(0,0,0,0.12)] lg:shadow-none">
        <div className="lg:sticky lg:top-24 flex flex-col gap-3 lg:gap-6">
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <p className="text-xs font-bold" style={{ fontFamily: "var(--font-heading)" }}>
              Преглед во живо
            </p>
            <button
              type="button"
              onClick={() => setPreviewOpen((v) => !v)}
              className="text-xs font-semibold px-3 py-1.5 rounded-full"
              style={{ background: "var(--primary-tint)", color: "var(--primary-dark)" }}
            >
              {previewOpen ? "Сокриј ▲" : "Прикажи ▼"}
            </button>
          </div>

          <div className={`flex flex-wrap items-center justify-center gap-2 ${previewOpen ? "" : "hidden lg:flex"}`}>
            {!singleSided && (
              <>
                <button
                  onClick={() => setSide("front")}
                  className="btn"
                  style={{ background: side === "front" ? "var(--ink)" : "var(--chip-bg)", color: side === "front" ? "var(--card-bg)" : "var(--ink)", padding: "8px 18px" }}
                >
                  Предна
                </button>
                <button
                  onClick={() => setSide("back")}
                  className="btn"
                  style={{ background: side === "back" ? "var(--ink)" : "var(--chip-bg)", color: side === "back" ? "var(--card-bg)" : "var(--ink)", padding: "8px 18px" }}
                >
                  Задна
                </button>
                <span className="w-px h-6 mx-1" style={{ background: "var(--line)" }} />
              </>
            )}
            <button
              type="button"
              onClick={() => setSnap((v) => !v)}
              aria-pressed={snap}
              className="btn"
              title="Порамни ги QR кодот и елементите на мрежа"
              style={{
                padding: "8px 16px",
                background: snap ? "var(--primary-tint)" : "var(--card-bg)",
                color: snap ? "var(--primary-dark)" : "var(--ink)",
                border: `1.5px solid ${snap ? "var(--primary)" : "var(--line)"}`,
              }}
            >
              <Icon name="grid" size={15} /> Мрежа {snap ? "вкл." : "искл."}
            </button>
          </div>

          <div
            className={`mx-auto w-full transition-all ${previewOpen ? "" : "hidden lg:block"}`}
            style={{ maxWidth: previewCompactWidth }}
          >
            {side === "front" ? (
              <CardFrontPreview
                design={design}
                metal={isMetal}
                editable={design.mode !== "info"}
                qrEditable
                snap={snap}
                selectedId={selectedId}
                onSelectElement={setSelectedId}
                onMoveElement={moveElement}
                onQrChange={updateQr}
              />
            ) : (
              <CardBackPreview
                design={design}
                metal={isMetal}
                editable={design.mode !== "info"}
                qrEditable
                snap={snap}
                selectedId={selectedId}
                onSelectElement={setSelectedId}
                onMoveElement={moveElement}
                onQrChange={updateQr}
              />
            )}
          </div>

          {design.mode !== "info" && (
            <div className="card-surface p-4 hidden lg:block">
              <p className="text-xs font-semibold text-[var(--ink-soft)] mb-3">
                Елементи на оваа страна ({sideElements.length + (qrVisibleOn(design, side) ? 1 : 0)}) - кликни за да уредиш, влечи за да поместиш
              </p>
              {qrVisibleOn(design, side) && (
                <button
                  type="button"
                  onClick={() => setSelectedId(QR_ID)}
                  title="QR кодот не може да се избрише - видливоста се менува во делот „QR код“"
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold mb-2"
                  style={{
                    borderColor: selectedId === QR_ID ? "var(--primary)" : "var(--line)",
                    background: selectedId === QR_ID ? "var(--primary-tint)" : "var(--card-bg)",
                  }}
                >
                  <Icon name="qr" size={12} /> QR код <span aria-hidden>🔒</span>
                </button>
              )}
              {sideElements.length === 0 ? (
                <p className="text-xs text-[var(--ink-soft)]">Сè уште нема елементи.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {sideElements.map((el) => (
                    <button
                      key={el.id}
                      onClick={() => setSelectedId(el.id)}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold"
                      style={{
                        borderColor: selectedId === el.id ? "var(--gold)" : "var(--line)",
                        background: selectedId === el.id ? "var(--primary-tint)" : "var(--card-bg)",
                      }}
                    >
                      {el.type === "text" && el.content.slice(0, 14)}
                      {el.type === "sticker" && el.content}
                      {el.type === "photo" && "Слика"}
                      <span
                        role="button"
                        aria-label="Избриши"
                        className="ml-1 flex items-center justify-center rounded-full hover:bg-black/10"
                        style={{ width: 16, height: 16 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          removeElement(el.id);
                        }}
                      >
                        <Icon name="close" size={10} />
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="card-surface p-6 hidden lg:block">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-semibold text-[var(--ink-soft)]">Количина</span>
              <div className="flex items-center gap-3">
                <button
                  className="w-8 h-8 rounded-full border flex items-center justify-center"
                  style={{ borderColor: "var(--line)" }}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                >
                  -
                </button>
                <span className="w-6 text-center font-semibold">{quantity}</span>
                <button
                  className="w-8 h-8 rounded-full border flex items-center justify-center"
                  style={{ borderColor: "var(--line)" }}
                  onClick={() => setQuantity((q) => q + 1)}
                >
                  +
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between mb-5">
              <span className="text-sm font-semibold text-[var(--ink-soft)]">Вкупно</span>
              <span className="text-xl font-extrabold">{formatMKD(price)}</span>
            </div>
            <button onClick={handleAddToCart} className="btn btn-primary btn-block mb-3">
              <Icon name="cart" size={18} /> Додади во кошничка
            </button>
            <button onClick={handleSaveDesign} className="btn btn-outline btn-block">
              <Icon name="save" size={18} /> Зачувај дизајн во профил
            </button>
            {saveMsg && <p className="text-xs text-center mt-3 text-[var(--ink-soft)]">{saveMsg}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="font-bold text-lg mb-4" style={{ fontFamily: "var(--font-heading)" }}>{title}</h2>
      <div className="card-surface p-6">{children}</div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div>
      <label className="label-field">{label}</label>
      <input className="input-field" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function ColorRow({
  label,
  value,
  presets,
  onChange,
}: {
  label: string;
  value: string;
  presets: string[];
  onChange: (c: string) => void;
}) {
  return (
    <div>
      <label className="label-field">{label}</label>
      <div className="flex flex-wrap gap-2">
        {presets.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={c}
            className="rounded-full border-2 transition-transform hover:scale-110"
            style={{ width: 32, height: 32, background: c, borderColor: value === c ? "var(--gold)" : "var(--line)" }}
            onClick={() => onChange(c)}
          />
        ))}
      </div>
    </div>
  );
}

function UploadBox({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | null;
  onChange: (url: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div>
      <label className="label-field">{label}</label>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = () => onChange(reader.result as string);
          reader.readAsDataURL(f);
        }}
      />
      {value ? (
        <div className="relative overflow-hidden border" style={{ borderColor: "var(--line)", aspectRatio: "85.6 / 53.98", borderRadius: CARD_RADIUS }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt={label} className="w-full h-full object-cover" />
          <button
            type="button"
            className="absolute top-2 right-2 bg-white rounded-full p-1 shadow"
            onClick={() => onChange(null)}
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full border-2 border-dashed flex flex-col items-center justify-center gap-2 text-sm text-[var(--ink-soft)] hover:border-[var(--gold)] transition-colors"
          style={{ borderColor: "var(--line)", aspectRatio: "85.6 / 53.98", borderRadius: CARD_RADIUS }}
        >
          <Icon name="grid" size={24} />
          Кликни за прикачување
          <span className="text-xs">PNG или JPG</span>
        </button>
      )}
    </div>
  );
}

