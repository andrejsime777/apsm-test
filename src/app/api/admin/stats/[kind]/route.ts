import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { contactMessages, designs, orderItems, orders, products, users } from "@/db/schema";
import { requireAdmin } from "@/lib/productAdmin";
import { COUNT_INT, SUM_INT, monthExpr, olderThan6Months, outerIdRef } from "@/lib/dialect";

export const dynamic = "force-dynamic";

const OPEN = ["pending", "processing", "shipped"];

/** One order row as shown in the popups. */
async function orderRows(onlyOpen: boolean) {
  const rows = await db
    .select({
      id: orders.id,
      status: orders.status,
      total: orders.total,
      createdAt: orders.createdAt,
      shippingName: orders.shippingName,
      shippingPhone: orders.shippingPhone,
      shippingCity: orders.shippingCity,
      shippingAddress: orders.shippingAddress,
      notes: orders.notes,
      customer: users.name,
      email: users.email,
    })
    .from(orders)
    .leftJoin(users, eq(users.id, orders.userId))
    .orderBy(desc(orders.createdAt));

  const items = await db
    .select({ orderId: orderItems.orderId, name: orderItems.productName, qty: orderItems.quantity, hasDesign: sql<boolean>`${orderItems.designSnapshot} is not null` })
    .from(orderItems);

  return rows
    .filter((o) => !onlyOpen || OPEN.includes(o.status))
    .map((o) => ({
      ...o,
      items: items.filter((i) => i.orderId === o.id).map(({ name, qty, hasDesign }) => ({ name, qty, hasDesign })),
    }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { denied } = await requireAdmin();
  if (denied) return denied;
  const { kind } = await params;

  switch (kind) {
    case "orders":
      return NextResponse.json({ orders: await orderRows(false) });

    case "open":
      return NextResponse.json({ orders: await orderRows(true) });

    case "revenue": {
      // Cash on delivery: money is only collected once an order is delivered.
      const byStatus = await db
        .select({ status: orders.status, count: sql<number>`${sql.raw(COUNT_INT())}`, sum: sql<string>`coalesce(sum(${orders.total}),0)` })
        .from(orders)
        .groupBy(orders.status);

      const byProduct = await db
        .select({
          name: orderItems.productName,
          qty: sql<number>`${sql.raw(SUM_INT(orderItems.quantity.name))}`,
          sum: sql<string>`sum(${orderItems.unitPrice} * ${orderItems.quantity})`,
        })
        .from(orderItems)
        .innerJoin(orders, eq(orders.id, orderItems.orderId))
        .where(sql`${orders.status} <> 'cancelled'`)
        .groupBy(orderItems.productName)
        .orderBy(sql`sum(${orderItems.unitPrice} * ${orderItems.quantity}) desc`);

      const byMonth = await db
        .select({
          month: monthExpr(orders.createdAt),
          count: sql<number>`${sql.raw(COUNT_INT())}`,
          sum: sql<string>`coalesce(sum(${orders.total}),0)`,
        })
        .from(orders)
        .where(sql`${orders.status} <> 'cancelled' and ${olderThan6Months(orders.createdAt)}`)
        .groupBy(sql`1`)
        .orderBy(sql`1`);

      return NextResponse.json({
        byStatus: byStatus.map((r) => ({ ...r, sum: Number(r.sum) })),
        byProduct: byProduct.map((r) => ({ ...r, sum: Number(r.sum) })),
        byMonth: byMonth.map((r) => ({ ...r, sum: Number(r.sum) })),
      });
    }

    case "users": {
      const rows = await db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          phone: users.phone,
          role: users.role,
          createdAt: users.createdAt,
          // Correlated subqueries use explicit aliases: drizzle renders bare column names
          // inside select expressions, so an unqualified "id" would bind to the inner table.
          orders: sql<number>`(select ${sql.raw(COUNT_INT())} from orders o where o.user_id = ${sql.raw(outerIdRef("users"))})`,
          spent: sql<string>`(select coalesce(sum(o.total),0) from orders o where o.user_id = ${sql.raw(outerIdRef("users"))} and o.status <> 'cancelled')`,
          designs: sql<number>`(select ${sql.raw(COUNT_INT())} from designs d where d.user_id = ${sql.raw(outerIdRef("users"))})`,
        })
        .from(users)
        .orderBy(desc(users.createdAt));
      return NextResponse.json({ users: rows.map((u) => ({ ...u, spent: Number(u.spent) })) });
    }

    case "messages": {
      const rows = await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt));
      return NextResponse.json({ messages: rows });
    }

    case "designs": {
      const rows = await db
        .select({ design: designs, owner: users.name, email: users.email, product: products.name })
        .from(designs)
        .leftJoin(users, eq(users.id, designs.userId))
        .leftJoin(products, eq(products.id, designs.productId))
        .orderBy(desc(designs.createdAt));
      return NextResponse.json({
        designs: rows.map((r) => ({ ...r.design, owner: r.owner, email: r.email, product: r.product })),
      });
    }

    default:
      return NextResponse.json({ error: "Непознат преглед" }, { status: 404 });
  }
}
