"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "../Icon";
import { formatMKD } from "@/lib/format";
import OrderDesignPreview, { type OrderDesignSnapshot } from "../account/OrderDesignPreview";
import UserManager, { type AdminUserRow } from "./UserManager";

type Kind = "orders" | "open" | "revenue" | "users" | "messages" | "designs";

const STATUS: Record<string, { label: string; bg: string; fg: string }> = {
  pending: { label: "Во обработка", bg: "var(--primary-tint)", fg: "var(--primary)" },
  processing: { label: "Се подготвува", bg: "rgba(58, 91, 191, 0.16)", fg: "#7595ff" },
  shipped: { label: "Испратена", bg: "rgba(116, 66, 200, 0.16)", fg: "#b88fff" },
  delivered: { label: "Доставена", bg: "rgba(30, 122, 68, 0.18)", fg: "#4ade80" },
  cancelled: { label: "Откажана", bg: "var(--pill-neutral-bg)", fg: "var(--ink-soft)" },
};
const STATUS_ORDER = ["pending", "processing", "shipped", "delivered", "cancelled"];

const CARDS: Array<{ kind: Kind; label: string; icon: string; title: string; highlight?: boolean }> = [
  { kind: "orders", label: "Сите нарачки", icon: "cart", title: "Сите нарачки" },
  { kind: "open", label: "Отворени", icon: "refresh", title: "Отворени нарачки", highlight: true },
  { kind: "revenue", label: "Приход", icon: "check", title: "Приход" },
  { kind: "users", label: "Корисници", icon: "user", title: "Корисници" },
  { kind: "messages", label: "Пораки", icon: "mail", title: "Контакт пораки" },
  { kind: "designs", label: "Дизајни", icon: "brush", title: "Зачувани дизајни" },
];

export type StatValues = Record<Kind, number | string>;

const fmtDate = (d: string) => new Date(d).toLocaleString("mk-MK", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default function AdminStatCards({ values, currentUserId }: { values: StatValues; currentUserId: number }) {
  const [open, setOpen] = useState<Kind | null>(null);
  const card = CARDS.find((c) => c.kind === open);

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-10">
        {CARDS.map((c) => (
          <button
            key={c.kind}
            type="button"
            onClick={() => setOpen(c.kind)}
            className="card-surface p-5 text-left group relative"
            aria-haspopup="dialog"
          >
            <span
              className="flex items-center justify-center rounded-xl mb-3"
              style={{ width: 40, height: 40, background: c.highlight ? "var(--primary)" : "var(--primary-tint)" }}
            >
              <Icon name={c.icon} size={18} className={c.highlight ? "text-white" : "text-[var(--primary)]"} />
            </span>
            <p className="text-xl font-extrabold truncate">{c.kind === "revenue" ? formatMKD(Number(values.revenue)) : values[c.kind]}</p>
            <p className="text-xs text-[var(--ink-soft)] flex items-center justify-between gap-1">
              {c.label}
              <span className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" aria-hidden>
                <Icon name="arrow" size={13} />
              </span>
            </p>
          </button>
        ))}
      </div>

      {open && card && (
        <Modal title={card.title} icon={card.icon} onClose={() => setOpen(null)}>
          <PopupBody kind={open} currentUserId={currentUserId} />
        </Modal>
      )}
    </>
  );
}

/* ================================================================ modal */

function Modal({ title, icon, onClose, children }: { title: string; icon: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // lock page scroll behind the sheet
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-6"
      style={{ background: "rgba(39,40,41,0.55)", backdropFilter: "blur(2px)" }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full sm:max-w-3xl flex flex-col rounded-t-[28px] sm:rounded-[28px] shadow-2xl border"
        style={{ maxHeight: "min(92dvh, 860px)", background: "var(--card-bg)", borderColor: "var(--line)", color: "var(--ink)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-3">
          <span className="block rounded-full" style={{ width: 40, height: 4, background: "#d6d6d8" }} />
        </div>
        <div className="flex items-center justify-between gap-3 px-6 pt-4 sm:pt-6 pb-4 border-b" style={{ borderColor: "var(--line)" }}>
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex items-center justify-center rounded-xl shrink-0" style={{ width: 38, height: 38, background: "var(--primary-tint)" }}>
              <Icon name={icon} size={17} className="text-[var(--primary)]" />
            </span>
            <h2 className="font-extrabold text-xl truncate" style={{ fontFamily: "var(--font-heading)" }}>{title}</h2>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-full hover:bg-black/5 shrink-0" aria-label="Затвори">
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5" style={{ overscrollBehavior: "contain" }}>
          {children}
        </div>
      </div>
    </div>
  );
}

/* ============================================================= data */

function useStats<T>(kind: Kind) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch(`/api/admin/stats/${kind}`, { cache: "no-store" });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Грешка");
      setData(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Грешка при вчитување");
    }
  }, [kind]);
  useEffect(() => {
    load();
  }, [load]);
  return { data, error, reload: load };
}

function PopupBody({ kind, currentUserId }: { kind: Kind; currentUserId: number }) {
  switch (kind) {
    case "orders":
      return <OrdersView kind="orders" />;
    case "open":
      return <OrdersView kind="open" />;
    case "revenue":
      return <RevenueView />;
    case "users":
      return <UsersView currentUserId={currentUserId} />;
    case "messages":
      return <MessagesView />;
    case "designs":
      return <DesignsView />;
  }
}

function Loading() {
  return (
    <div className="grid gap-3" aria-busy="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="rounded-2xl animate-pulse" style={{ height: 72, background: "var(--chip-bg)" }} />
      ))}
    </div>
  );
}

function Empty({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="text-center py-12">
      <span className="inline-flex items-center justify-center rounded-2xl mb-3" style={{ width: 52, height: 52, background: "var(--chip-bg)" }}>
        <Icon name={icon} size={22} className="text-[var(--ink-lightest)]" />
      </span>
      <p className="text-sm text-[var(--ink-soft)]">{text}</p>
    </div>
  );
}

function ErrorBox({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div className="rounded-xl p-4 text-sm flex items-center justify-between gap-3" style={{ background: "#fdecea", color: "#c0392b" }}>
      {text}
      <button type="button" onClick={onRetry} className="font-semibold underline">Обиди се пак</button>
    </div>
  );
}

function Search({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <input
      className="input-field mb-4"
      style={{ fontSize: "0.9rem" }}
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  );
}

function Pill({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status, bg: "var(--pill-neutral-bg)", fg: "#54595F" };
  return (
    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap" style={{ background: s.bg, color: s.fg }}>
      {s.label}
    </span>
  );
}

/* ============================================================ orders */

type OrderRow = {
  id: number;
  status: string;
  total: string;
  createdAt: string;
  shippingName: string;
  shippingPhone: string;
  shippingCity: string;
  shippingAddress: string;
  notes: string | null;
  customer: string | null;
  email: string | null;
  items: Array<{ name: string; qty: number; hasDesign: boolean }>;
};

function OrdersView({ kind }: { kind: "orders" | "open" }) {
  const router = useRouter();
  const { data, error, reload } = useStats<{ orders: OrderRow[] }>(kind);
  const [filter, setFilter] = useState<string>("all");
  const [q, setQ] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  const rows = useMemo(() => {
    const list = data?.orders ?? [];
    const needle = q.trim().toLowerCase();
    return list.filter(
      (o) =>
        (filter === "all" || o.status === filter) &&
        (!needle ||
          [String(o.id), o.shippingName, o.customer, o.email, o.shippingPhone, o.shippingCity].some((v) => v?.toLowerCase().includes(needle))),
    );
  }, [data, filter, q]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const o of data?.orders ?? []) c[o.status] = (c[o.status] ?? 0) + 1;
    return c;
  }, [data]);

  async function setStatus(id: number, status: string) {
    setBusy(id);
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setBusy(null);
    if (res.ok) {
      await reload();
      router.refresh(); // keep the dashboard numbers behind the popup in sync
    }
  }

  if (error) return <ErrorBox text={error} onRetry={reload} />;
  if (!data) return <Loading />;
  if (data.orders.length === 0)
    return <Empty icon="cart" text={kind === "open" ? "Нема отворени нарачки 🎉" : "Сè уште нема нарачки."} />;

  const statusesShown = STATUS_ORDER.filter((s) => counts[s]);
  const sum = rows.reduce((acc, o) => acc + Number(o.total), 0);

  return (
    <>
      <Search value={q} onChange={setQ} placeholder="Барај по број, име, е-маил, телефон, град…" />
      {statusesShown.length > 1 && (
        <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1 mb-4">
          <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>Сите ({data.orders.length})</FilterChip>
          {statusesShown.map((s) => (
            <FilterChip key={s} active={filter === s} onClick={() => setFilter(s)}>
              {STATUS[s].label} ({counts[s]})
            </FilterChip>
          ))}
        </div>
      )}
      <p className="text-xs text-[var(--ink-lightest)] mb-3">
        {rows.length} нарачки · вкупно {formatMKD(sum)}
      </p>

      <div className="grid gap-3">
        {rows.map((o) => {
          const isOpen = expanded === o.id;
          return (
            <div key={o.id} className="rounded-2xl border" style={{ borderColor: isOpen ? "var(--primary)" : "var(--line)" }}>
              <button type="button" className="w-full text-left p-4 flex items-start justify-between gap-3" onClick={() => setExpanded(isOpen ? null : o.id)} aria-expanded={isOpen}>
                <div className="min-w-0">
                  <p className="font-bold">
                    #{o.id} · {o.customer || o.shippingName}
                  </p>
                  <p className="text-xs text-[var(--ink-soft)] mt-0.5 truncate">
                    {fmtDate(o.createdAt)} · {o.shippingCity}
                  </p>
                  <p className="text-xs text-[var(--ink-lightest)] mt-0.5 truncate">{o.items.map((i) => `${i.name} ×${i.qty}`).join(", ")}</p>
                </div>
                <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
                  <span className="font-extrabold">{formatMKD(o.total)}</span>
                  <Pill status={o.status} />
                </div>
              </button>

              {isOpen && (
                <div className="px-4 pb-4 grid gap-3 border-t pt-4" style={{ borderColor: "var(--line)" }}>
                  <div className="grid sm:grid-cols-2 gap-3 text-sm">
                    <Info label="Примач" value={o.shippingName} />
                    <Info label="Телефон" value={o.shippingPhone} href={`tel:${o.shippingPhone.replace(/\s/g, "")}`} />
                    <Info label="Адреса" value={`${o.shippingAddress}, ${o.shippingCity}`} />
                    <Info label="Сметка" value={o.email || "—"} href={o.email ? `mailto:${o.email}` : undefined} />
                  </div>
                  {o.notes && <Info label="Забелешка" value={o.notes} />}
                  <div>
                    <p className="label-field">Ставки</p>
                    <ul className="grid gap-1 text-sm">
                      {o.items.map((i, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <Icon name="check" size={13} className="text-[var(--primary)]" />
                          {i.name} × {i.qty}
                          {i.hasDesign && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: "var(--primary-tint)", color: "var(--primary-dark)" }}>ДИЗАЈН</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="label-field mb-0 mr-1">Статус:</span>
                    {STATUS_ORDER.map((s) => (
                      <button
                        key={s}
                        type="button"
                        disabled={busy === o.id || o.status === s}
                        onClick={() => setStatus(o.id, s)}
                        className="text-xs font-semibold px-3 py-1.5 rounded-full border-2 transition-colors disabled:cursor-default"
                        style={{
                          borderColor: o.status === s ? STATUS[s].fg : "var(--line)",
                          background: o.status === s ? STATUS[s].bg : "var(--card-bg)",
                          color: o.status === s ? STATUS[s].fg : "var(--ink)",
                          opacity: busy === o.id && o.status !== s ? 0.5 : 1,
                        }}
                      >
                        {STATUS[s].label}
                      </button>
                    ))}
                  </div>
                  {o.items.some((i) => i.hasDesign) && (
                    <a href={`/admin?view=all#order-${o.id}`} className="text-sm font-semibold text-[var(--primary)] inline-flex items-center gap-1">
                      Отвори го дизајнот за печатење <Icon name="arrow" size={14} />
                    </a>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {rows.length === 0 && <Empty icon="cart" text="Нема нарачки што одговараат на филтерот." />}
      </div>
    </>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full border-2 transition-colors"
      style={{
        borderColor: active ? "var(--primary)" : "var(--line)",
        background: active ? "var(--primary-tint)" : "var(--card-bg)",
        color: active ? "var(--primary-dark)" : "var(--ink)",
      }}
    >
      {children}
    </button>
  );
}

function Info({ label, value, href }: { label: string; value: string; href?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] uppercase tracking-wide text-[var(--ink-lightest)]">{label}</p>
      {href ? (
        <a href={href} className="font-semibold break-words text-[var(--primary-dark)] underline underline-offset-2">{value}</a>
      ) : (
        <p className="font-semibold break-words whitespace-pre-line">{value}</p>
      )}
    </div>
  );
}

/* =========================================================== revenue */

type Revenue = {
  byStatus: Array<{ status: string; count: number; sum: number }>;
  byProduct: Array<{ name: string; qty: number; sum: number }>;
  byMonth: Array<{ month: string; count: number; sum: number }>;
};

const MONTHS = ["јан", "фев", "мар", "апр", "мај", "јун", "јул", "авг", "сеп", "окт", "ное", "дек"];

function RevenueView() {
  const { data, error, reload } = useStats<Revenue>("revenue");
  if (error) return <ErrorBox text={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const get = (s: string) => data.byStatus.find((r) => r.status === s) ?? { count: 0, sum: 0 };
  const collected = get("delivered");
  const expected = ["pending", "processing", "shipped"].reduce(
    (a, s) => ({ count: a.count + get(s).count, sum: a.sum + get(s).sum }),
    { count: 0, sum: 0 },
  );
  const cancelled = get("cancelled");
  const valid = collected.count + expected.count;
  const avg = valid ? (collected.sum + expected.sum) / valid : 0;

  if (data.byStatus.length === 0) return <Empty icon="check" text="Сè уште нема приход - нема нарачки." />;

  const maxProduct = Math.max(1, ...data.byProduct.map((p) => p.sum));
  const maxMonth = Math.max(1, ...data.byMonth.map((m) => m.sum));

  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 gap-3">
        <Tile label="Наплатено" hint={`${collected.count} доставени`} value={formatMKD(collected.sum)} tone="#1e7a44" bg="#e8f7ee" />
        <Tile label="Очекувано при достава" hint={`${expected.count} во тек`} value={formatMKD(expected.sum)} tone="#B95327" bg="var(--primary-tint)" />
        <Tile label="Просечна нарачка" hint={`од ${valid} нарачки`} value={formatMKD(avg)} tone="var(--ink)" bg="var(--chip-bg)" />
        <Tile label="Откажано" hint={`${cancelled.count} нарачки`} value={formatMKD(cancelled.sum)} tone="#7A7A7A" bg="var(--pill-neutral-bg)" />
      </div>
      <p className="text-xs text-[var(--ink-lightest)] -mt-3">
        Плаќање при достава: парите се наплатени дури кога нарачката е „Доставена“. Приходот на контролната табла ги вклучува наплатените и очекуваните.
      </p>

      {data.byProduct.length > 0 && (
        <section>
          <h3 className="font-bold mb-3">По продукт</h3>
          <div className="grid gap-3">
            {data.byProduct.map((p) => (
              <Bar key={p.name} label={p.name} sub={`${p.qty} парчиња`} value={formatMKD(p.sum)} pct={(p.sum / maxProduct) * 100} />
            ))}
          </div>
        </section>
      )}

      {data.byMonth.length > 0 && (
        <section>
          <h3 className="font-bold mb-3">Последни 6 месеци</h3>
          <div className="grid gap-3">
            {data.byMonth.map((m) => {
              const [y, mo] = m.month.split("-");
              return <Bar key={m.month} label={`${MONTHS[Number(mo) - 1]} ${y}`} sub={`${m.count} нарачки`} value={formatMKD(m.sum)} pct={(m.sum / maxMonth) * 100} />;
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function Tile({ label, hint, value, tone, bg }: { label: string; hint: string; value: string; tone: string; bg: string }) {
  return (
    <div className="rounded-2xl p-4 border" style={{ background: bg, borderColor: "var(--line)" }}>
      <p className="text-xs font-semibold" style={{ color: tone }}>{label}</p>
      <p className="text-lg sm:text-xl font-extrabold mt-1 break-words" style={{ color: tone }}>{value}</p>
      <p className="text-[11px] text-[var(--ink-soft)] mt-0.5">{hint}</p>
    </div>
  );
}

function Bar({ label, sub, value, pct }: { label: string; sub: string; value: string; pct: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm mb-1">
        <span className="font-semibold truncate">
          {label} <span className="font-normal text-xs text-[var(--ink-lightest)]">· {sub}</span>
        </span>
        <span className="font-bold shrink-0">{value}</span>
      </div>
      <div className="h-2.5 rounded-full overflow-hidden" style={{ background: "var(--pill-neutral-bg)" }}>
        <div className="h-full rounded-full" style={{ width: `${Math.max(2, pct)}%`, background: "linear-gradient(90deg, var(--primary), var(--primary-dark))" }} />
      </div>
    </div>
  );
}

/* ============================================================= users */

type UserRow = AdminUserRow;

function UsersView({ currentUserId }: { currentUserId: number }) {
  const { data, error, reload } = useStats<{ users: UserRow[] }>("users");

  if (error) return <ErrorBox text={error} onRetry={reload} />;
  if (!data) return <Loading />;

  return (
    <>
      <p className="text-sm text-[var(--ink-soft)] mb-4">Кликни на профил за уредување. Овде можеш и да додаваш нови сметки.</p>
      <UserManager users={data.users} currentUserId={currentUserId} />
    </>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl py-2 px-1" style={{ background: "var(--cream)" }}>
      <p className="text-sm font-extrabold truncate">{value}</p>
      <p className="text-[10px] text-[var(--ink-lightest)]">{label}</p>
    </div>
  );
}

/* ========================================================== messages */

type Message = { id: number; name: string; email: string; phone: string | null; subject: string | null; message: string; createdAt: string };

function MessagesView() {
  const { data, error, reload } = useStats<{ messages: Message[] }>("messages");
  const [q, setQ] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);

  if (error) return <ErrorBox text={error} onRetry={reload} />;
  if (!data) return <Loading />;
  if (data.messages.length === 0) return <Empty icon="mail" text="Нема пораки од контакт формата." />;

  const needle = q.trim().toLowerCase();
  const rows = data.messages.filter((m) => !needle || [m.name, m.email, m.subject, m.message].some((v) => v?.toLowerCase().includes(needle)));

  return (
    <>
      <Search value={q} onChange={setQ} placeholder="Барај во пораките…" />
      <div className="grid gap-3">
        {rows.map((m) => {
          const isOpen = expanded === m.id;
          const long = m.message.length > 160;
          return (
            <div key={m.id} className="rounded-2xl border p-4" style={{ borderColor: "var(--line)" }}>
              <div className="flex items-start justify-between gap-3 mb-1">
                <p className="font-bold">{m.name}</p>
                <p className="text-[11px] text-[var(--ink-lightest)] shrink-0">{fmtDate(m.createdAt)}</p>
              </div>
              {m.subject && <p className="text-sm font-semibold mb-1">{m.subject}</p>}
              <p className="text-sm text-[var(--ink-soft)] whitespace-pre-line break-words">
                {long && !isOpen ? `${m.message.slice(0, 160)}…` : m.message}
              </p>
              {long && (
                <button type="button" onClick={() => setExpanded(isOpen ? null : m.id)} className="text-xs font-semibold text-[var(--primary)] mt-1">
                  {isOpen ? "Помалку" : "Прочитај цела"}
                </button>
              )}
              <div className="flex flex-wrap gap-2 mt-3">
                <a
                  href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || "Вашата порака до APS-M"}`)}`}
                  className="btn btn-dark"
                  style={{ padding: "7px 14px", fontSize: "0.78rem" }}
                >
                  <Icon name="mail" size={13} /> Одговори
                </a>
                {m.phone && (
                  <a href={`tel:${m.phone.replace(/\s/g, "")}`} className="btn btn-outline" style={{ padding: "7px 14px", fontSize: "0.78rem" }}>
                    <Icon name="phone" size={13} /> {m.phone}
                  </a>
                )}
              </div>
            </div>
          );
        })}
        {rows.length === 0 && <Empty icon="mail" text="Нема пораки што одговараат." />}
      </div>
    </>
  );
}

/* =========================================================== designs */

type DesignRow = OrderDesignSnapshot & { id: number; createdAt: string; owner: string | null; email: string | null; product: string | null };

function DesignsView() {
  const { data, error, reload } = useStats<{ designs: DesignRow[] }>("designs");
  const [q, setQ] = useState("");

  if (error) return <ErrorBox text={error} onRetry={reload} />;
  if (!data) return <Loading />;
  if (data.designs.length === 0) return <Empty icon="brush" text="Корисниците сè уште немаат зачувано дизајни." />;

  const needle = q.trim().toLowerCase();
  const rows = data.designs.filter((d) => !needle || [d.name, d.owner, d.email, d.product].some((v) => v?.toLowerCase().includes(needle)));

  return (
    <>
      <Search value={q} onChange={setQ} placeholder="Барај по име, корисник, продукт…" />
      <div className="grid sm:grid-cols-2 gap-4">
        {rows.map((d) => (
          <div key={d.id} className="rounded-2xl border p-4" style={{ borderColor: "var(--line)" }}>
            <div className="flex items-start justify-between gap-2 mb-1">
              <p className="font-bold truncate">{d.name}</p>
              <p className="text-[11px] text-[var(--ink-lightest)] shrink-0">{new Date(d.createdAt).toLocaleDateString("mk-MK")}</p>
            </div>
            <p className="text-xs text-[var(--ink-soft)] truncate">
              {d.owner || "—"} · {d.product || "продукт избришан"}
            </p>
            <OrderDesignPreview snapshot={d} />
          </div>
        ))}
        {rows.length === 0 && <Empty icon="brush" text="Нема дизајни што одговараат." />}
      </div>
    </>
  );
}
