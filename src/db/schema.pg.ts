import {
  pgTable,
  serial,
  text,
  varchar,
  integer,
  numeric,
  boolean,
  timestamp,
  jsonb,
  real,
} from "drizzle-orm/pg-core";

// PostgreSQL dialect of the schema (used when DATABASE_URL starts with postgresql://).
// The MySQL twin lives in schema.mysql.ts. src/db/schema.ts picks one at runtime.

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 191 }).notNull(),
  email: varchar("email", { length: 191 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  phone: varchar("phone", { length: 64 }),
  role: varchar("role", { length: 16 }).notNull().default("user"),
  shippingName: varchar("shipping_name", { length: 191 }),
  shippingPhone: varchar("shipping_phone", { length: 64 }),
  shippingAddress: varchar("shipping_address", { length: 255 }),
  shippingCity: varchar("shipping_city", { length: 128 }),
  shippingNotes: text("shipping_notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const consents = pgTable("consents", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  email: varchar("email", { length: 191 }).notNull(),
  channel: varchar("channel", { length: 32 }).notNull(),
  accepted: boolean("accepted").notNull().default(true),
  analytics: boolean("analytics").notNull().default(false),
  marketing: boolean("marketing").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 191 }).notNull().unique(),
  name: varchar("name", { length: 191 }).notNull(),
  type: varchar("type", { length: 32 }).notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  oldPrice: numeric("old_price", { precision: 10, scale: 2 }),
  description: text("description").notNull(),
  images: jsonb("images").$type<string[]>().notNull().default([]),
  shortDescription: varchar("short_description", { length: 255 }),
  features: jsonb("features").$type<string[]>().notNull().default([]),
  badge: varchar("badge", { length: 32 }),
  designer: varchar("designer", { length: 24 }).notNull().default("card"),
  customizable: boolean("customizable").notNull().default(true),
  active: boolean("active").notNull().default(true),
  featured: boolean("featured").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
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

export const designs = pgTable("designs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  productId: integer("product_id").references(() => products.id),
  name: varchar("name", { length: 191 }).notNull().default("Мој дизајн"),
  mode: varchar("mode", { length: 16 }).notNull().default("info"),
  frontBg: varchar("front_bg", { length: 32 }).notNull().default("#0b0f19"),
  backBg: varchar("back_bg", { length: 32 }).notNull().default("#0b0f19"),
  accentColor: varchar("accent_color", { length: 32 }).notNull().default("#F66A2D"),
  textColor: varchar("text_color", { length: 32 }).notNull().default("#ffffff"),
  logoUrl: text("logo_url"),
  frontImage: text("front_image"),
  backImage: text("back_image"),
  qrPosition: varchar("qr_position", { length: 16 }).notNull().default("bottom-right"),
  qrX: real("qr_x"),
  qrY: real("qr_y"),
  qrSide: varchar("qr_side", { length: 16 }).notNull().default("front"),
  qrSize: real("qr_size").notNull().default(22),
  shape: varchar("shape", { length: 24 }).notNull().default("card"),
  fields: jsonb("fields").$type<Record<string, string>>().notNull().default({}),
  elements: jsonb("elements").$type<DesignElement[]>().notNull().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  status: varchar("status", { length: 32 }).notNull().default("pending"),
  paymentMethod: varchar("payment_method", { length: 32 }).notNull().default("cash_on_delivery"),
  shippingName: varchar("shipping_name", { length: 191 }).notNull(),
  shippingPhone: varchar("shipping_phone", { length: 64 }).notNull(),
  shippingAddress: text("shipping_address").notNull(),
  shippingCity: varchar("shipping_city", { length: 128 }).notNull(),
  notes: text("notes"),
  total: numeric("total", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").references(() => orders.id).notNull(),
  productId: integer("product_id").references(() => products.id),
  designId: integer("design_id").references(() => designs.id),
  productName: varchar("product_name", { length: 191 }).notNull(),
  unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
  quantity: integer("quantity").notNull().default(1),
  designSnapshot: jsonb("design_snapshot").$type<Record<string, unknown> | null>(),
});

export const clientSites = pgTable("client_sites", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 191 }).notNull().unique(),
  userId: integer("user_id").references(() => users.id).notNull(),
  orderId: integer("order_id").references(() => orders.id),
  businessName: varchar("business_name", { length: 191 }).notNull(),
  fullName: varchar("full_name", { length: 191 }),
  jobTitle: varchar("job_title", { length: 191 }),
  companyName: varchar("company_name", { length: 191 }),
  template: varchar("template", { length: 24 }).notNull().default("classic"),
  tagline: varchar("tagline", { length: 255 }),
  logoUrl: text("logo_url"),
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

export const contactMessages = pgTable("contact_messages", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 191 }).notNull(),
  email: varchar("email", { length: 191 }).notNull(),
  phone: varchar("phone", { length: 64 }),
  subject: varchar("subject", { length: 255 }),
  message: text("message").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
