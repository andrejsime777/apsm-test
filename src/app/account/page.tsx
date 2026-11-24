import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { db } from "@/db";
import { orders, designs, clientSites, consents, users } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { formatMKD } from "@/lib/format";
import LogoutButton from "@/components/account/LogoutButton";
import AccountNav from "@/components/account/AccountNav";
import ProfileForm from "@/components/account/ProfileForm";
import CookieManageButton from "@/components/account/CookieManageButton";
import OrderDesignPreview, { type OrderDesignSnapshot } from "@/components/account/OrderDesignPreview";
import SavedDesignCard from "@/components/account/SavedDesignCard";
import { products as productsTable } from "@/db/schema";
import Icon from "@/components/Icon";

export const dynamic = "force-dynamic";

const statusLabels: Record<string, string> = {
  pending: "Во обработка",
  processing: "Се подготвува",
  shipped: "Испратена",
  delivered: "Доставена",
  cancelled: "Откажана",
};

const channelLabels: Record<string, string> = {
  registration: "Регистрација",
  contact: "Контакт форма",
  checkout: "Нарачка",
  cookie: "Колачиња",
  account: "Профил",
};

export default async function AccountPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/account");

  const [myOrders, myDesigns, myConsents, [mySite], [me]] = await Promise.all([
    db.select().from(orders).where(eq(orders.userId, session.userId)).orderBy(desc(orders.createdAt)),
    db.select().from(designs).where(eq(designs.userId, session.userId)).orderBy(desc(designs.createdAt)),
    db.select().from(consents).where(eq(consents.userId, session.userId)).orderBy(desc(consents.createdAt)),
    db.select().from(clientSites).where(eq(clientSites.userId, session.userId)).orderBy(desc(clientSites.createdAt)),
    db.select().from(users).where(eq(users.id, session.userId)).limit(1),
  ]);

  const allProducts = await db.select().from(productsTable);
  const slugById = new Map<string, string>(allProducts.map((p: any) => [p.id, p.slug] as [string, string]));

  return (
    <main className="section">
      <div className="container-app">
        <AccountNav />
        <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
          <div>
            <p className="eyebrow mb-2">Мој профил</p>
            <h1 className="font-extrabold text-3xl" style={{ fontFamily: "var(--font-heading)" }}>
              Здраво, {session.name.split(" ")[0]} 👋
            </h1>
            <p className="text-sm text-[var(--ink-soft)] mt-1">{session.email}</p>
          </div>
          <LogoutButton />
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <Stat label="Нарачки" value={myOrders.length} icon="cart" />
          <Stat label="Зачувани дизајни" value={myDesigns.length} icon="brush" />
          <Stat label="APS Профил Сајт" value={mySite ? 1 : 0} icon="grid" />
          <Stat label="Согласности" value={myConsents.length} icon="check" />
        </div>

        <div className="grid lg:grid-cols-2 gap-8 mb-12">
          <div className="card-surface p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-bold text-lg" style={{ fontFamily: "var(--font-heading)" }}>Лични податоци</h2>
              <Link href="/account/profile" className="text-xs font-semibold text-[var(--primary)] underline underline-offset-2">
                Целосно уредување →
              </Link>
            </div>
            <ProfileForm
              initial={{
                name: me.name,
                phone: me.phone,
                shippingName: me.shippingName,
                shippingPhone: me.shippingPhone,
                shippingAddress: me.shippingAddress,
                shippingCity: me.shippingCity,
                shippingNotes: me.shippingNotes,
              }}
            />
          </div>

          <div className="card-surface p-6">
            <h2 className="font-bold text-lg mb-4" style={{ fontFamily: "var(--font-heading)" }}>Приватност и податоци (GDPR)</h2>
            {myConsents.length === 0 ? (
              <p className="text-sm text-[var(--ink-soft)] mb-4">Нема евидентирани согласности.</p>
            ) : (
              <div className="flex flex-col gap-2 mb-4 max-h-48 overflow-auto pr-1">
                {myConsents.slice(0, 8).map((c) => (
                  <div key={c.id} className="flex items-center justify-between text-sm rounded-lg px-3 py-2" style={{ background: "var(--primary-tint)" }}>
                    <span className="font-semibold">{channelLabels[c.channel] || c.channel}</span>
                    <span className="text-xs text-[var(--ink-soft)]">
                      {c.marketing ? "маркетинг ✓" : "маркетинг ✕"} · {new Date(c.createdAt).toLocaleDateString("mk-MK")}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-3">
              <Link href="/api/account/export" className="btn btn-dark" style={{ padding: "10px 22px" }}>
                <Icon name="save" size={16} /> Извези ги моите податоци
              </Link>
              <CookieManageButton />
            </div>
            <p className="text-xs text-[var(--ink-lightest)] mt-3">
              Според GDPR имаш право на пристап, исправка, бришење и преносливост на податоците.{" "}
              <Link href="/gdpr" className="underline font-semibold">Прочитај ја политиката</Link>.
            </p>
          </div>
        </div>

        {mySite && (
          <div className="card-surface p-6 mb-12 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-bold mb-1">Твојот APS Профил Сајт</p>
              <p className="text-sm text-[var(--ink-soft)]">
                /site/{mySite.slug} · {mySite.published ? "Објавен" : "Нацрт"}
              </p>
            </div>
            <div className="flex gap-3">
              <Link href="/account/site" className="btn btn-outline">Уреди сајт</Link>
              {mySite.published && (
                <Link href={`/site/${mySite.slug}`} className="btn btn-dark">Прегледај</Link>
              )}
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-10">
          <div>
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-bold text-xl" style={{ fontFamily: "var(--font-heading)" }}>Мои нарачки</h2>
              {myOrders.length > 0 && (
                <Link href="/account/orders" className="text-xs font-semibold text-[var(--primary)] underline underline-offset-2">
                  Види ги сите →
                </Link>
              )}
            </div>
            {myOrders.length === 0 ? (
              <div className="card-surface p-8 text-center text-sm text-[var(--ink-soft)]">
                Немаш нарачки. <Link href="/products" className="underline font-semibold">Погледни ги продуктите</Link>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {myOrders.map((o) => (
                  <Link key={o.id} href={`/account/orders/${o.id}`} className="card-surface p-5 flex items-center justify-between">
                    <div>
                      <p className="font-bold">Нарачка #{o.id}</p>
                      <p className="text-xs text-[var(--ink-soft)]">{new Date(o.createdAt).toLocaleDateString("mk-MK")}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{formatMKD(o.total)}</p>
                      <p className="text-xs font-semibold" style={{ color: "var(--primary)" }}>{statusLabels[o.status] || o.status}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 id="designs" className="font-bold text-xl mb-4" style={{ fontFamily: "var(--font-heading)", scrollMarginTop: 96 }}>Зачувани дизајни</h2>
            {myDesigns.length === 0 ? (
              <div className="card-surface p-8 text-center text-sm text-[var(--ink-soft)]">
                Немаш зачувано дизајни. <Link href="/products" className="underline font-semibold">Пробај го дизајнерот</Link>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {myDesigns.map((d) => (
                  <SavedDesignCard
                    key={d.id}
                    design={d as unknown as OrderDesignSnapshot & { id: number; createdAt: Date }}
                    productSlug={slugById.get(String(d.productId ?? -1)) || "smart-kartichka"}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function Stat({ label, value, icon }: { label: string; value: number; icon: string }) {
  return (
    <div className="card-surface p-6">
      <span className="flex items-center justify-center rounded-xl mb-4" style={{ width: 44, height: 44, background: "var(--primary-tint)" }}>
        <Icon name={icon} size={20} className="text-[var(--primary)]" />
      </span>
      <p className="text-2xl font-extrabold">{value}</p>
      <p className="text-sm text-[var(--ink-soft)]">{label}</p>
    </div>
  );
}
