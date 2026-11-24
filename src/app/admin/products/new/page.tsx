import Link from "next/link";
import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { getSession } from "@/lib/auth";
import AdminNav from "@/components/admin/AdminNav";
import ProductForm from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Нов продукт | Админ | APS-M" };

export default async function NewProductPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin/products/new");
  if (session.role !== "admin") redirect("/account");

  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${products.sortOrder}),0)` }).from(products);

  return (
    <main className="section">
      <div className="container-app">
        <AdminNav />
        <div className="mb-8">
          <Link href="/admin/products" className="text-sm text-[var(--ink-soft)] hover:text-[var(--ink)]">← Продукти</Link>
          <h1 className="font-extrabold text-3xl mt-2" style={{ fontFamily: "var(--font-heading)" }}>Нов продукт</h1>
        </div>
        <ProductForm nextSortOrder={max + 1} />
      </div>
    </main>
  );
}
