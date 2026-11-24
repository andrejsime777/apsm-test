import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { formatMKD } from "@/lib/format";
import AccountNav from "@/components/account/AccountNav";
import Icon from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata = { title: "Мои нарачки | APS-M" };

const statusLabels: Record<string, string> = {
  pending: "Во обработка",
  processing: "Се подготвува",
  shipped: "Испратена",
  delivered: "Доставена",
  cancelled: "Откажана",
};

export default async function AccountOrdersPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/account/orders");

  const myOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, session.userId))
    .orderBy(desc(orders.createdAt));

  return (
    <main className="section">
      <div className="container-app max-w-3xl">
        <AccountNav />
        <p className="eyebrow mb-2">Мој профил</p>
        <h1 className="font-extrabold text-3xl mb-8" style={{ fontFamily: "var(--font-heading)" }}>
          Мои нарачки
        </h1>

        {myOrders.length === 0 ? (
          <div className="card-surface p-12 text-center">
            <p className="text-[var(--ink-soft)] mb-6">Немаш нарачки.</p>
            <Link href="/products" className="btn btn-primary">
              Погледни ги продуктите
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {myOrders.map((o) => (
              <Link key={o.id} href={`/account/orders/${o.id}`} className="card-surface p-5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-bold">Нарачка #{o.id}</p>
                  <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                    {new Date(o.createdAt).toLocaleDateString("mk-MK")} · {o.shippingCity}
                  </p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <p className="font-bold">{formatMKD(o.total)}</p>
                    <p className="text-xs font-semibold" style={{ color: "var(--primary)" }}>
                      {statusLabels[o.status] || o.status}
                    </p>
                  </div>
                  <Icon name="arrow" size={16} className="text-[var(--ink-lightest)]" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
