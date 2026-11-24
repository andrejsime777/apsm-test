import { redirect } from "next/navigation";
import { desc, sql } from "drizzle-orm";
import { COUNT_INT, outerIdRef } from "@/lib/dialect";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSession } from "@/lib/auth";
import AdminNav from "@/components/admin/AdminNav";
import UserManager from "@/components/admin/UserManager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Корисници | Админ | APS-M" };

export default async function AdminUsersPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin/users");
  if (session.role !== "admin") redirect("/account");

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      createdAt: users.createdAt,
      orders: sql<number>`(select ${sql.raw(COUNT_INT())} from orders o where o.user_id = ${sql.raw(outerIdRef("users"))})`,
      spent: sql<string>`(select coalesce(sum(o.total),0) from orders o where o.user_id = ${sql.raw(outerIdRef("users"))} and o.status <> 'cancelled')`,
      designs: sql<number>`(select ${sql.raw(COUNT_INT())} from designs d where d.user_id = ${sql.raw(outerIdRef("users"))})`,
    })
    .from(users)
    .orderBy(desc(users.createdAt));

  return (
    <main className="section">
      <div className="container-app">
        <AdminNav />
        <div className="mb-6">
          <p className="eyebrow mb-2">Сметки</p>
          <h1 className="font-extrabold text-3xl" style={{ fontFamily: "var(--font-heading)" }}>Корисници</h1>
          <p className="text-sm text-[var(--ink-soft)] mt-1">Кликни на корисник за да ги уредиш податоците, типот на сметка или лозинката.</p>
        </div>
        <UserManager
          currentUserId={session.userId}
          users={rows.map((u) => ({ ...u, spent: Number(u.spent), createdAt: u.createdAt.toISOString() }))}
        />
      </div>
    </main>
  );
}
