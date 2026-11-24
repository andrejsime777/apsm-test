import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, orders, orderItems, designs, clientSites, consents } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { eq, desc } from "drizzle-orm";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не сте најавени" }, { status: 401 });

  const [user] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  if (!user) return NextResponse.json({ error: "Корисникот не е пронајден" }, { status: 404 });

  const [myOrders, myOrderItems, myDesigns, mySites, myConsents] = await Promise.all([
    db.select().from(orders).where(eq(orders.userId, user.id)).orderBy(desc(orders.createdAt)),
    db.select().from(orderItems),
    db.select().from(designs).where(eq(designs.userId, user.id)),
    db.select().from(clientSites).where(eq(clientSites.userId, user.id)),
    db.select().from(consents).where(eq(consents.userId, user.id)).orderBy(desc(consents.createdAt)),
  ]);

  const orderIds = new Set(myOrders.map((o) => o.id));
  const items = myOrderItems.filter((i) => orderIds.has(i.orderId)).map((i) => ({ ...i, passwordHash: undefined }));

  const exportData = {
    exportedAt: new Date().toISOString(),
    controller: "APS-M Marketing, ул. Перо Наков бр. 10, Скопје",
    profile: {
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      shippingName: user.shippingName,
      shippingPhone: user.shippingPhone,
      shippingAddress: user.shippingAddress,
      shippingCity: user.shippingCity,
      shippingNotes: user.shippingNotes,
      createdAt: user.createdAt,
    },
    orders: myOrders,
    orderItems: items,
    designs: myDesigns,
    clientSites: mySites,
    consents: myConsents,
  };

  return new NextResponse(JSON.stringify(exportData, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="aps-m-moi-podatoci-${user.id}.json"`,
    },
  });
}
