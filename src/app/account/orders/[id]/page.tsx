import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { db } from "@/db";
import { designs, orders, orderItems, products } from "@/db/schema";
import { and, eq, inArray } from "drizzle-orm";
import { formatMKD } from "@/lib/format";
import Icon from "@/components/Icon";
import OrderDesignPreview, { type OrderDesignSnapshot } from "@/components/account/OrderDesignPreview";
import SaveOrderDesignButton from "@/components/account/SaveOrderDesignButton";

export const dynamic = "force-dynamic";

const statusLabels: Record<string, string> = {
  pending: "Во обработка",
  processing: "Се подготвува",
  shipped: "Испратена",
  delivered: "Доставена",
  cancelled: "Откажана",
};

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ success?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/account");

  const { id } = await params;
  const { success } = await searchParams;
  const orderId = parseInt(id, 10);
  if (Number.isNaN(orderId)) notFound();

  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.userId, session.userId)))
    .limit(1);
  if (!order) notFound();

  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));

  // Which items are already saved to this customer's designs, and product slugs for "order again".
  const designIds = items.map((i) => i.designId).filter((v): v is number => v !== null);
  const savedIds = new Set(
    designIds.length
      ? (await db.select({ id: designs.id }).from(designs).where(and(inArray(designs.id, designIds), eq(designs.userId, session.userId)))).map((d) => d.id)
      : [],
  );
  const productIds = items.map((i) => i.productId).filter((v): v is number => v !== null);
  const productRows = productIds.length
    ? await db.select({ id: products.id, slug: products.slug, active: products.active, designer: products.designer }).from(products).where(inArray(products.id, productIds))
    : [];
  const slugFor = (id: number | null) => {
    const p = productRows.find((r) => r.id === id);
    return p && p.active && p.designer !== "none" ? p.slug : null;
  };

  return (
    <main className="section">
      <div className="container-app max-w-3xl">
        {success && (
          <div className="grid gap-4 mb-8">
            <div className="rounded-2xl p-5 flex items-center gap-3 text-sm font-semibold" style={{ background: "#e8f7ee", color: "#1e7a44" }}>
              <Icon name="check" size={20} className="shrink-0" />
              <span>Нарачката е успешно примена! Ќе ве контактираме за потврда и достава со плаќање при прием.</span>
            </div>

            <div
              className="card-surface p-6 sm:p-8 rounded-3xl border-2 relative overflow-hidden"
              style={{ borderColor: "var(--primary)", background: "linear-gradient(135deg, var(--primary-tint), var(--card-bg))" }}
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[11px] font-extrabold uppercase px-3 py-1 rounded-full text-white" style={{ background: "var(--primary)" }}>
                  СЛЕДЕН ЧЕКОР
                </span>
                <span className="text-xs font-semibold text-[var(--ink-soft)]">Дигитален профил сајт</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--ink)] mb-2" style={{ fontFamily: "var(--font-heading)" }}>
                Прилагодете го вашиот дигитален профил сајт
              </h2>
              <p className="text-sm text-[var(--ink-soft)] leading-relaxed mb-6 max-w-xl">
                Ова е профилот што се отвора кога некој ќе ја тапне вашата нова SMART картичка. Додадете слика, титула, социјални мрежи и изберете дизајн веднаш!
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/account/site" className="btn btn-primary">
                  <Icon name="brush" size={16} /> Персонализирај го мојот профил сајт
                </Link>
                <Link href="/account" className="btn btn-outline">
                  Мој профил
                </Link>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <h1 className="font-extrabold text-3xl" style={{ fontFamily: "var(--font-heading)" }}>
            Нарачка #{order.id}
          </h1>
          <span className="text-sm font-bold px-4 py-2 rounded-full" style={{ background: "var(--primary-tint)", color: "var(--gold)" }}>
            {statusLabels[order.status] || order.status}
          </span>
        </div>

        <div className="card-surface p-6 mb-6">
          <h2 className="font-bold mb-4">Ставки</h2>
          <div className="flex flex-col gap-3">
            {items.map((item) => (
                <div key={item.id} className="border-b pb-4" style={{ borderColor: "var(--line)" }}>
                  <div className="flex justify-between text-sm">
                    <div>
                      <p className="font-semibold">{item.productName} × {item.quantity}</p>
                    </div>
                    <span className="font-bold">{formatMKD(item.unitPrice * item.quantity)}</span>
                  </div>
                  {item.designSnapshot && (
                    <>
                      <OrderDesignPreview snapshot={item.designSnapshot as OrderDesignSnapshot} />
                      <SaveOrderDesignButton
                        itemId={item.id}
                        initiallySaved={item.designId !== null && savedIds.has(item.designId)}
                        productSlug={slugFor(item.productId)}
                      />
                    </>
                  )}
                </div>
            ))}
          </div>
          <div className="flex justify-between font-extrabold text-lg pt-4">
            <span>Вкупно</span>
            <span>{formatMKD(order.total)}</span>
          </div>
        </div>

        <div className="card-surface p-6 mb-6">
          <h2 className="font-bold mb-4">Достава</h2>
          <p className="text-sm text-[var(--ink-soft)]">{order.shippingName} · {order.shippingPhone}</p>
          <p className="text-sm text-[var(--ink-soft)]">{order.shippingAddress}, {order.shippingCity}</p>
          <p className="text-sm text-[var(--ink-soft)] mt-2">Плаќање при достава</p>
        </div>

        <Link href="/account" className="btn btn-outline">Назад кон профил</Link>
      </div>
    </main>
  );
}
