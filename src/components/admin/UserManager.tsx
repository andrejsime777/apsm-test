"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "../Icon";
import { formatMKD } from "@/lib/format";

export type AdminUserRow = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  createdAt: string;
  orders: number;
  spent: number;
  designs: number;
};

const fmtDate = (d: string) => new Date(d).toLocaleDateString("mk-MK", { day: "2-digit", month: "2-digit", year: "numeric" });

export default function UserManager({ users, currentUserId }: { users: AdminUserRow[]; currentUserId: number }) {
  const [q, setQ] = useState("");
  const [role, setRole] = useState<"all" | "user" | "admin">("all");
  const [editing, setEditing] = useState<AdminUserRow | null>(null);
  const [adding, setAdding] = useState(false);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return users.filter(
      (u) => (role === "all" || u.role === role) && (!needle || [u.name, u.email, u.phone].some((v) => v?.toLowerCase().includes(needle))),
    );
  }, [users, q, role]);

  const nAdmins = users.filter((u) => u.role === "admin").length;

  return (
    <>
      <div className="card-surface p-4 mb-5 grid sm:grid-cols-[minmax(0,1fr)_auto] gap-3 items-center" style={{ transform: "none" }}>
        <input
          className="input-field"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Барај по име, е-маил, телефон…"
        />
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="btn btn-primary shrink-0"
          style={{ padding: "9px 16px", fontSize: "0.8rem" }}
        >
          + Додади корисник
        </button>
        <div className="flex gap-2 overflow-x-auto scrollbar-none">
          {([
            ["all", `Сите (${users.length})`],
            ["user", `Корисници (${users.length - nAdmins})`],
            ["admin", `Админи (${nAdmins})`],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setRole(id)}
              className="shrink-0 text-xs font-semibold px-3 py-2 rounded-full border-2 transition-colors"
              style={{
                borderColor: role === id ? "var(--primary)" : "var(--line)",
                background: role === id ? "var(--primary-tint)" : "var(--card-bg)",
                color: role === id ? "var(--primary-dark)" : "var(--ink)",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3">
        {rows.map((u) => (
          <button
            key={u.id}
            type="button"
            onClick={() => setEditing(u)}
            className="card-surface p-4 text-left grid gap-3 md:grid-cols-[minmax(0,1fr)_110px_300px_auto] items-center"
            style={{ transform: "none" }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Avatar u={u} />
              <div className="min-w-0">
                <p className="font-bold truncate">
                  {u.name} {u.id === currentUserId && <span className="text-xs font-semibold text-[var(--ink-lightest)]">(ти)</span>}
                </p>
                <p className="text-xs text-[var(--ink-soft)] truncate">{u.email}</p>
                {u.phone && <p className="text-xs text-[var(--ink-lightest)] truncate">{u.phone}</p>}
              </div>
            </div>
            <RoleBadge role={u.role} />
            <div className="grid grid-cols-3 gap-2 text-center">
              <Mini label="Нарачки" value={String(u.orders)} />
              <Mini label="Потрошено" value={formatMKD(u.spent)} />
              <Mini label="Дизајни" value={String(u.designs)} />
            </div>
            <span className="btn btn-dark justify-self-start md:justify-self-end" style={{ padding: "8px 16px", fontSize: "0.8rem" }}>
              <Icon name="brush" size={13} /> Уреди
            </span>
          </button>
        ))}
        {rows.length === 0 && (
          <div className="card-surface p-10 text-center text-sm text-[var(--ink-soft)]" style={{ transform: "none" }}>
            Нема корисници што одговараат.
          </div>
        )}
      </div>

      {editing && (
        <EditUserModal
          user={editing}
          isSelf={editing.id === currentUserId}
          isLastAdmin={editing.role === "admin" && nAdmins <= 1}
          onClose={() => setEditing(null)}
        />
      )}
      {adding && <EditUserModal user={null} isSelf={false} isLastAdmin={false} onClose={() => setAdding(false)} />}
    </>
  );
}

function Avatar({ u }: { u: AdminUserRow }) {
  return (
    <span
      className="flex items-center justify-center rounded-full font-bold text-white shrink-0"
      style={{ width: 42, height: 42, background: u.role === "admin" ? "var(--ink)" : "var(--primary)" }}
    >
      {u.name.trim().slice(0, 1).toUpperCase()}
    </span>
  );
}

function RoleBadge({ role }: { role: string }) {
  return (
    <span
      className="text-[11px] font-bold px-2.5 py-1 rounded-full justify-self-start"
      style={role === "admin" ? { background: "var(--primary-tint)", color: "var(--primary-dark)" } : { background: "var(--pill-neutral-bg)", color: "var(--ink-soft)" }}
    >
      {role === "admin" ? "Администратор" : "Корисник"}
    </span>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl py-2 px-1" style={{ background: "var(--cream)" }}>
      <p className="text-sm font-extrabold truncate text-[var(--ink)]">{value}</p>
      <p className="text-[10px] text-[var(--ink-lightest)]">{label}</p>
    </div>
  );
}

/* ------------------------------------------------------------ editor */

function EditUserModal({
  user,
  isSelf,
  isLastAdmin,
  onClose,
}: {
  user: AdminUserRow | null;
  isSelf: boolean;
  isLastAdmin: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const isNew = !user;
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [role, setRole] = useState(user?.role ?? "user");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<{ text: string; field: string | null } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const roleLocked = !isNew && user.role === "admin" && (isSelf || isLastAdmin);
  const dirty = isNew || name !== user?.name || email !== user?.email || phone !== (user?.phone ?? "") || role !== user?.role || password !== "";

  async function save() {
    setSaving(true);
    setError(null);
    const res = await fetch(isNew ? "/api/admin/users" : `/api/admin/users/${user.id}`, {
      method: isNew ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone, role, password }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError({ text: data.error || "Грешка при зачувување", field: data.field ?? null });
      return;
    }
    router.refresh();
    if (data.note) {
      setNotice(data.note);
      setPassword("");
    } else {
      onClose();
    }
  }

  async function remove() {
    if (isNew || !user) return;
    if (!confirm(`Трајно избриши ја сметката на „${user.name}“?\n\nСе бришат и зачуваните дизајни, профил сајтот и согласностите.`)) return;
    setDeleting(true);
    setError(null);
    const res = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    setDeleting(false);
    if (!res.ok) {
      setError({ text: data.error || "Грешка при бришење", field: null });
      return;
    }
    router.refresh();
    onClose();
  }

  const border = (f: string) => (error?.field === f ? { borderColor: "#c0392b" } : undefined);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-6"
      style={{ background: "rgba(39,40,41,0.55)" }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? "Додади корисник" : `Уреди ${user?.name ?? "корисник"}`}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-[28px] sm:rounded-[28px] shadow-2xl flex flex-col border"
        style={{ maxHeight: "min(92dvh, 820px)", background: "var(--card-bg)", borderColor: "var(--line)", color: "var(--ink)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-6 pt-6 pb-4 border-b" style={{ borderColor: "var(--line)" }}>
          <div className="flex items-center gap-3 min-w-0">
            {user ? <Avatar u={{ ...user, role }} /> : <span className="flex items-center justify-center rounded-full font-bold text-white" style={{ width: 42, height: 42, background: "var(--primary)" }}>+</span>}
            <div className="min-w-0">
              <p className="font-extrabold truncate" style={{ fontFamily: "var(--font-heading)" }}>{isNew ? "Додади корисник" : "Уреди корисник"}</p>
              <p className="text-xs text-[var(--ink-lightest)]">{isNew ? "Нова сметка" : `ID ${user.id} · регистриран ${fmtDate(user.createdAt)}`}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-full hover:bg-black/5" aria-label="Затвори">
            <Icon name="close" size={20} />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 grid gap-4">
          <div>
            <label className="label-field">Име и презиме</label>
            <input className="input-field" style={border("name")} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label-field">Е-маил (се користи за најава)</label>
            <input className="input-field" style={border("email")} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="label-field">Телефон</label>
            <input className="input-field" style={border("phone")} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+389 70 000 000" />
          </div>

          <div>
            <label className="label-field">Тип на корисник</label>
            <div className="grid grid-cols-2 gap-2">
              {([
                ["user", "Корисник", "Нарачува, дизајнира, свој профил", "user"],
                ["admin", "Администратор", "Целосен пристап до админ панелот", "briefcase"],
              ] as const).map(([id, label, hint, icon]) => {
                const active = role === id;
                const disabled = roleLocked && id === "user";
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setRole(id)}
                    className="text-left rounded-xl border-2 p-3 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ borderColor: active ? "var(--primary)" : "var(--line)", background: active ? "var(--primary-tint)" : "var(--card-bg)" }}
                  >
                    <span className="flex items-center gap-2 font-bold text-sm">
                      <Icon name={icon} size={15} /> {label}
                    </span>
                    <span className="block text-[11px] text-[var(--ink-soft)] mt-1">{hint}</span>
                  </button>
                );
              })}
            </div>
            {roleLocked && (
              <p className="text-[11px] text-[var(--ink-lightest)] mt-2">
                {isSelf ? "Не можеш да си го одземеш сопствениот админ пристап." : "Ова е единствениот администратор."}
              </p>
            )}
            {role === "admin" && user?.role !== "admin" && (
              <p className="text-[11px] mt-2 rounded-lg px-3 py-2" style={{ background: "var(--primary-tint)", color: "var(--primary)" }}>
                Корисникот ќе има целосен пристап до нарачки, продукти и други корисници.
              </p>
            )}
          </div>

          <div>
            <label className="label-field">{isNew ? "Лозинка *" : "Нова лозинка (опционално)"}</label>
            <input
              className="input-field"
              style={border("password")}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isNew ? "Минимум 6 знаци" : "Остави празно за да не се менува"}
            />
          </div>

          {!isNew && user && (
            <div className="grid grid-cols-3 gap-2 text-center">
              <Mini label="Нарачки" value={String(user.orders)} />
              <Mini label="Потрошено" value={formatMKD(user.spent)} />
              <Mini label="Дизајни" value={String(user.designs)} />
            </div>
          )}

          {error && <p className="text-sm rounded-lg px-3 py-2" style={{ background: "#fdecea", color: "#c0392b" }}>{error.text}</p>}
          {notice && <p className="text-sm rounded-lg px-3 py-2" style={{ background: "#e8f7ee", color: "#1e7a44" }}>Зачувано ✓ {notice}</p>}
        </div>

        <div className="px-6 pb-6 pt-4 border-t grid gap-2" style={{ borderColor: "var(--line)" }}>
          <button type="button" onClick={save} disabled={saving || !dirty} className="btn btn-primary btn-block">
            {saving ? "Се зачувува..." : isNew ? "Креирај корисник" : dirty ? "Зачувај промени" : "Нема промени"}
          </button>
          {!isNew && !isSelf && user && (
            <button
              type="button"
              onClick={remove}
              disabled={deleting || user.orders > 0 || isLastAdmin}
              title={user.orders > 0 ? "Сметки со нарачки не се бришат" : undefined}
              className="btn btn-block disabled:opacity-40"
              style={{ background: "#fdecea", color: "#c0392b" }}
            >
              <Icon name="close" size={14} /> {deleting ? "Се брише..." : "Избриши сметка"}
            </button>
          )}
          {!isNew && user && !isSelf && user.orders > 0 && (
            <p className="text-[11px] text-center text-[var(--ink-lightest)]">Сметката има нарачки, па не може да се избрише.</p>
          )}
        </div>
      </div>
    </div>
  );
}
