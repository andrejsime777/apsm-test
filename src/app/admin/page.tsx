import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { db } from "@/db";
import { orders, users, contactMessages, orderItems } from "@/db/schema";
import { desc, sql } from "drizzle-orm";
import { COUNT_INT } from "@/lib/dialect";
import { formatMKD } from "@/lib/format";
import StatusSelect from "@/components/admin/StatusSelect";
import AdminDesignPanel from "@/components/admin/AdminDesignPanel";
import Icon from "@/components/Icon";
import AdminNav from "@/components/admin/AdminNav";
import AdminStatCards from "@/components/admin/AdminStatCards";
import type { DesignState } from "@/components/designer/CardPreview";

export const dynamic = "force-dynamic";
export const metadata = { title: "Админ панел | APS-M" };

const OPEN_STATUSES = ["pending", "processing", "shipped"];

const statusLabels: Record<string, string> = {
  pending: "Во обработка",
  processing: "Се подготвува",
  shipped: "Испратена",
  delivered: "Доставена",
  cancelled: "Откажана",
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin");
  if (session.role !== "admin") redirect("/account");

  const { view } = await searchParams;
  const activeView = view === "all" ? "all" : "open";

  const statsRes = (await db.execute(sql`select
    (select ${sql.raw(COUNT_INT())} from orders) as total_orders,
    (select ${sql.raw(COUNT_INT())} from orders where status in ('pending','processing','shipped')) as open_orders,
    (select coalesce(sum(total),0) from orders where status <> 'cancelled') as revenue,
    (select ${sql.raw(COUNT_INT())} from users where role = 'user') as user_count,
    (select ${sql.raw(COUNT_INT())} from contact_messages) as message_count,
    (select ${sql.raw(COUNT_INT())} from designs) as design_count`)) as unknown as [Array<Record<string, number | string>>, unknown];
  const s = statsRes[0][0] as Record<string, number | string>;

  const allOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
  const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
  const messages = await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt));
  const allItems = await db.select().from(orderItems);

  const visibleOrders =
    activeView === "open" ? allOrders.filter((o) => OPEN_STATUSES.includes(o.status)) : allOrders;

  const userName = (id: number | null) => allUsers.find((u) => u.id === id)?.name ?? "—";

  return (
    <main className="section">
      <div className="container-app">
        <AdminNav />
        <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
          <div>
            <p className="eyebrow mb-2">Администраторски панел</p>
            <h1 className="font-extrabold text-3xl" style={{ fontFamily: "var(--font-heading)" }}>
              Контролна табла
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin/products/new" className="btn btn-primary" style={{ padding: "10px 20px" }}>
              <Icon name="check" size={15} /> Нов продукт
            </Link>
            <span className="text-sm font-bold px-4 py-2 rounded-full" style={{ background: "var(--primary-tint)", color: "var(--primary-dark)" }}>
              {session.email}
            </span>
          </div>
        </div>

        <AdminStatCards
          values={{
            orders: Number(s.total_orders),
            open: Number(s.open_orders),
            revenue: Number(s.revenue),
            users: Number(s.user_count),
            messages: Number(s.message_count),
            designs: Number(s.design_count),
          }}
          currentUserId={session.userId}
        />

        <section className="mb-14">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <h2 className="font-bold text-xl" style={{ fontFamily: "var(--font-heading)" }}>
              {activeView === "open" ? "Отворени нарачки" : "Сите нарачки"}
            </h2>
            <div className="flex gap-2">
              <Link
                href="/admin?view=open"
                className="btn"
                style={{
                  padding: "10px 20px",
                  background: activeView === "open" ? "var(--primary)" : "var(--pill-neutral-bg)",
                  color: activeView === "open" ? "var(--card-bg)" : "var(--ink)",
                }}
              >
                <Icon name="refresh" size={15} /> Отворени нарачки ({Number(s.open_orders)})
              </Link>
              <Link
                href="/admin?view=all"
                className="btn"
                style={{
                  padding: "10px 20px",
                  background: activeView === "all" ? "var(--primary)" : "var(--pill-neutral-bg)",
                  color: activeView === "all" ? "var(--card-bg)" : "var(--ink)",
                }}
              >
                Сите ({Number(s.total_orders)})
              </Link>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {visibleOrders.map((o) => {
              const items = allItems.filter((i) => i.orderId === o.id);
              return (
                <div key={o.id} id={`order-${o.id}`} className="card-surface p-6" style={{ scrollMarginTop: 96 }}>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-bold">Нарачка #{o.id} · {userName(o.userId)}</p>
                      <p className="text-xs text-[var(--ink-soft)] mt-1">
                        {new Date(o.createdAt).toLocaleString("mk-MK")} · {o.shippingCity} · {o.shippingPhone}
                      </p>
                      <p className="text-xs text-[var(--ink-soft)]">
                        {items.map((i) => `${i.productName} ×${i.quantity}`).join(", ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-semibold" style={{ color: "var(--primary)" }}>
                        {statusLabels[o.status] || o.status}
                      </span>
                      <span className="font-extrabold">{formatMKD(o.total)}</span>
                      <StatusSelect orderId={o.id} status={o.status} />
                    </div>
                  </div>

                  {items
                    .filter((i) => i.designSnapshot)
                    .map((i) => (
                      <AdminDesignPanel
                        key={i.id}
                        itemId={i.id}
                        productName={i.productName}
                        snapshot={i.designSnapshot as Partial<DesignState>}
                      />
                    ))}
                </div>
              );
            })}
            {visibleOrders.length === 0 && (
              <p className="text-sm text-[var(--ink-soft)]">
                {activeView === "open" ? "Нема отворени нарачки 🎉" : "Сè уште нема нарачки."}
              </p>
            )}
          </div>
        </section>

        <div className="grid lg:grid-cols-2 gap-10">
          <section>
            <h2 className="font-bold text-xl mb-5" style={{ fontFamily: "var(--font-heading)" }}>Корисници</h2>
            <div className="flex flex-col gap-3">
              {allUsers.map((u) => (
                <div key={u.id} className="card-surface p-4 flex items-center justify-between">
                  <div>
                    <p className="font-bold">{u.name}</p>
                    <p className="text-xs text-[var(--ink-soft)]">{u.email}</p>
                  </div>
                  <span
                    className="text-xs font-bold px-3 py-1 rounded-full"
                    style={
                      u.role === "admin"
                        ? { background: "var(--primary-tint)", color: "var(--primary-dark)" }
                        : { background: "var(--pill-neutral-bg)", color: "var(--ink-soft)" }
                    }
                  >
                    {u.role === "admin" ? "Админ" : "Корисник"}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="font-bold text-xl mb-5" style={{ fontFamily: "var(--font-heading)" }}>Контакт пораки</h2>
            <div className="flex flex-col gap-3">
              {messages.map((m) => (
                <div key={m.id} className="card-surface p-4">
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-bold">{m.name}</p>
                    <p className="text-xs text-[var(--ink-soft)]">{new Date(m.createdAt).toLocaleDateString("mk-MK")}</p>
                  </div>
                  <p className="text-xs text-[var(--ink-soft)] mb-2">{m.email} {m.phone ? `· ${m.phone}` : ""}</p>
                  {m.subject && <p className="text-sm font-semibold">{m.subject}</p>}
                  <p className="text-sm text-[var(--ink-soft)]">{m.message}</p>
                </div>
              ))}
              {messages.length === 0 && <p className="text-sm text-[var(--ink-soft)]">Нема пораки.</p>}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

