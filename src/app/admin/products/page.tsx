import Link from "next/link";
import { redirect } from "next/navigation";
import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, products } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { formatMKD } from "@/lib/format";
import { designerLabel, productTypeLabel } from "@/data/productOptions";
import AdminNav from "@/components/admin/AdminNav";
import { ProductActions, ProductToggle } from "@/components/admin/ProductRowActions";
import Icon from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata = { title: "Продукти | Админ | APS-M" };

export default async function AdminProductsPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin/products");
  if (session.role !== "admin") redirect("/account");

  const list = await db.select().from(products).orderBy(asc(products.sortOrder), asc(products.id));
  const sold = await db
    .select({ productId: orderItems.productId, qty: sql<number>`coalesce(sum(${orderItems.quantity}),0)` })
    .from(orderItems)
    .groupBy(orderItems.productId);
  const soldBy = new Map(sold.map((s) => [s.productId, s.qty]));

  const activeCount = list.filter((p) => p.active).length;

  return (
    <main className="section">
      <div className="container-app">
        <AdminNav />

        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <p className="eyebrow mb-2">Каталог</p>
            <h1 className="font-extrabold text-3xl" style={{ fontFamily: "var(--font-heading)" }}>Продукти</h1>
            <p className="text-sm text-[var(--ink-soft)] mt-1">
              {list.length} вкупно · {activeCount} активни · {list.length - activeCount} скриени
            </p>
          </div>
          <Link href="/admin/products/new" className="btn btn-primary">
            <Icon name="check" size={16} /> Додади продукт
          </Link>
        </div>

        {list.length === 0 ? (
          <div className="card-surface p-12 text-center">
            <p className="text-[var(--ink-soft)] mb-5">Нема продукти во каталогот.</p>
            <Link href="/admin/products/new" className="btn btn-primary">Додади го првиот продукт</Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {list.map((p) => {
              const onSale = !!p.oldPrice;
              const cover = p.images[0];
              return (
                <div
                  key={p.id}
                  className="card-surface p-4 grid gap-4 items-center md:grid-cols-[72px_minmax(0,1fr)_150px_170px_auto]"
                  style={{ transform: "none", opacity: p.active ? 1 : 0.62 }}
                >
                  <div className="rounded-xl overflow-hidden shrink-0" style={{ width: 72, height: 72, background: "var(--chip-bg)" }}>
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cover} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[10px] text-[var(--ink-lightest)]">нема слика</div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold truncate">{p.name}</p>
                      {!p.active && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: "var(--pill-neutral-bg)", color: "var(--ink-soft)" }}>СКРИЕН</span>
                      )}
                      {p.badge && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white" style={{ background: "var(--ink)" }}>{p.badge}</span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--ink-soft)] truncate">/{p.slug}</p>
                    <p className="text-xs text-[var(--ink-lightest)] mt-1">
                      {productTypeLabel(p.type)} · Дизајнер: {designerLabel(p.designer)} · {p.images.length} слики · продадени {soldBy.get(p.id) ?? 0}
                    </p>
                  </div>

                  <div>
                    {onSale && <p className="text-xs text-[var(--ink-lightest)] line-through">{formatMKD(p.oldPrice!)}</p>}
                    <p className="font-extrabold" style={{ color: onSale ? "#c0392b" : "var(--ink)" }}>{formatMKD(p.price)}</p>
                  </div>

                  <div className="flex flex-col gap-2">
                    <ProductToggle id={p.id} field="active" value={p.active} label="Активен" />
                    <ProductToggle id={p.id} field="featured" value={p.featured} label="На почетна" />
                  </div>

                  <ProductActions id={p.id} slug={p.slug} name={p.name} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
