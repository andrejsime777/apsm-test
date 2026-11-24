import {
  mysqlTable,
  int,
  varchar,
  text,
  decimal,
  float,
  boolean,
  timestamp,
  json,
  longtext,
} from "drizzle-orm/mysql-core";

// ---------------------------------------------------------------------------
// MySQL migration notes (pg-core -> mysql-core):
//   serial("id")                 -> int("id").autoincrement().primaryKey()
//   numeric(p, s)                -> decimal(p, s, { mode: "number" })  (mode number keeps JS numbers)
//   real("x")                    -> float("x")
//   jsonb("x").$type<T>()        -> json("x").$type<T>()   (no .default() — MySQL JSON defaults are unreliable; every insert provides a value)
//   boolean / varchar / text / timestamp(.defaultNow()) map 1:1
// ---------------------------------------------------------------------------

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 191 }).notNull(),
  email: varchar("email", { length: 191 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  phone: varchar("phone", { length: 64 }),
  role: varchar("role", { length: 16 }).notNull().default("user"),
  // Saved delivery defaults — edited in "Уреди профил", auto-filled at checkout.
  shippingName: varchar("shipping_name", { length: 191 }),
  shippingPhone: varchar("shipping_phone", { length: 64 }),
  shippingAddress: varchar("shipping_address", { length: 255 }),
  shippingCity: varchar("shipping_city", { length: 128 }),
  shippingNotes: text("shipping_notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const consents = mysqlTable("consents", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").references(() => users.id),
  email: varchar("email", { length: 191 }).notNull(),
  channel: varchar("channel", { length: 32 }).notNull(), // registration | contact | checkout | cookie | account
  accepted: boolean("accepted").notNull().default(true),
  analytics: boolean("analytics").notNull().default(false),
  marketing: boolean("marketing").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 191 }).notNull().unique(),
  name: varchar("name", { length: 191 }).notNull(),
  type: varchar("type", { length: 32 }).notNull(), // plastic | metal | sticker | stand | website
  price: decimal("price", { precision: 10, scale: 2, mode: "number" }).notNull(),
  oldPrice: decimal("old_price", { precision: 10, scale: 2, mode: "number" }),
  description: text("description").notNull(),
  images: json("images").$type<string[]>().notNull(),
  shortDescription: varchar("short_description", { length: 255 }),
  features: json("features").$type<string[]>().notNull(),
  badge: varchar("badge", { length: 32 }),
  // Which designer opens for this product: card | metal-card | sticker | stand | none
  designer: varchar("designer", { length: 24 }).notNull().default("card"),
  customizable: boolean("customizable").notNull().default(true),
  active: boolean("active").notNull().default(true),
  featured: boolean("featured").notNull().default(true),
  sortOrder: int("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type DesignElement = {
  id: string;
  type: "text" | "sticker" | "photo";
  side: "front" | "back";
  content: string;
  x: number;
  y: number;
  width: number;
  rotation: number;
  color: string;
  fontSize: number;
  textLayout?: "straight" | "circle";
  textRadius?: number;
};

export const designs = mysqlTable("designs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").references(() => users.id),
  productId: int("product_id").references(() => products.id),
  name: varchar("name", { length: 191 }).notNull().default("Мој дизајн"),
  mode: varchar("mode", { length: 16 }).notNull().default("info"),
  frontBg: varchar("front_bg", { length: 32 }).notNull().default("#0b0f19"),
  backBg: varchar("back_bg", { length: 32 }).notNull().default("#0b0f19"),
  accentColor: varchar("accent_color", { length: 32 }).notNull().default("#F66A2D"),
  textColor: varchar("text_color", { length: 32 }).notNull().default("#ffffff"),
  logoUrl: longtext("logo_url"),
  frontImage: longtext("front_image"),
  backImage: longtext("back_image"),
  qrPosition: varchar("qr_position", { length: 16 }).notNull().default("bottom-right"), // legacy fixed spot
  qrX: float("qr_x"), // free position: top-left % of width (null = use legacy qrPosition)
  qrY: float("qr_y"), // top-left % of height
  qrSide: varchar("qr_side", { length: 16 }).notNull().default("front"),
  qrSize: float("qr_size").notNull().default(22),
  shape: varchar("shape", { length: 24 }).notNull().default("card"),
  fields: json("fields").$type<Record<string, string>>().notNull(),
  elements: json("elements").$type<DesignElement[]>().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const orders = mysqlTable("orders", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id")
    .references(() => users.id)
    .notNull(),
  status: varchar("status", { length: 32 }).notNull().default("pending"),
  paymentMethod: varchar("payment_method", { length: 32 })
    .notNull()
    .default("cash_on_delivery"),
  shippingName: varchar("shipping_name", { length: 191 }).notNull(),
  shippingPhone: varchar("shipping_phone", { length: 64 }).notNull(),
  shippingAddress: text("shipping_address").notNull(),
  shippingCity: varchar("shipping_city", { length: 128 }).notNull(),
  notes: text("notes"),
  total: decimal("total", { precision: 10, scale: 2, mode: "number" }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const orderItems = mysqlTable("order_items", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("order_id")
    .references(() => orders.id)
    .notNull(),
  productId: int("product_id").references(() => products.id),
  designId: int("design_id").references(() => designs.id),
  productName: varchar("product_name", { length: 191 }).notNull(),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2, mode: "number" }).notNull(),
  quantity: int("quantity").notNull().default(1),
  designSnapshot: json("design_snapshot").$type<Record<string, unknown> | null>(),
});

export const clientSites = mysqlTable("client_sites", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 191 }).notNull().unique(),
  userId: int("user_id")
    .references(() => users.id)
    .notNull(),
  orderId: int("order_id").references(() => orders.id),
  businessName: varchar("business_name", { length: 191 }).notNull(),
  fullName: varchar("full_name", { length: 191 }),
  jobTitle: varchar("job_title", { length: 191 }),
  companyName: varchar("company_name", { length: 191 }),
  template: varchar("template", { length: 24 }).notNull().default("classic"),
  tagline: varchar("tagline", { length: 255 }),
  logoUrl: longtext("logo_url"),
  bio: text("bio"),
  phone: varchar("phone", { length: 64 }),
  email: varchar("email", { length: 191 }),
  website: varchar("website", { length: 191 }),
  instagram: varchar("instagram", { length: 191 }),
  facebook: varchar("facebook", { length: 191 }),
  tiktok: varchar("tiktok", { length: 191 }),
  linkedin: varchar("linkedin", { length: 191 }),
  whatsapp: varchar("whatsapp", { length: 64 }),
  viber: varchar("viber", { length: 64 }),
  themeColor: varchar("theme_color", { length: 32 }).notNull().default("#F66A2D"),
  published: boolean("published").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const contactMessages = mysqlTable("contact_messages", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 191 }).notNull(),
  email: varchar("email", { length: 191 }).notNull(),
  phone: varchar("phone", { length: 64 }),
  subject: varchar("subject", { length: 255 }),
  message: text("message").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
